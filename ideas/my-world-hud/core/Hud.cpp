#include "Hud.h"

#include <math.h>

namespace hud {

static const float kDegrees = 57.29578f;
static const int kLanes = 3;

static float clamp(float v, float lo, float hi) { return v < lo ? lo : v > hi ? hi : v; }
static float wrap(float degrees) {
  degrees = fmodf(degrees + 180.0f, 360.0f);
  return degrees < 0 ? degrees + 180.0f : degrees - 180.0f;
}
static bool overlaps(float a, float aw, float b, float bw) { return a < b + bw && b < a + aw; }

bool isOpen(const Place& p, int minute) {
  if (!p.hasHours) return true;
  for (int i = 0; i < p.spanCount; ++i) {
    const Span& s = p.spans[i];
    if (s.closes < s.opens ? minute >= s.opens || minute < s.closes
                           : minute >= s.opens && minute < s.closes)
      return true;
  }
  return false;
}

void Hud::clearPlaces() {
  count_ = labelCount_ = more_ = 0;
  candidate_ = dismissed_ = -1;
  unfocus();
}

bool Hud::addPlace(const Place& p) {
  if (count_ == kMaxPlaces) return false;
  places_[count_] = p;
  tracked_[count_] = Tracked();
  ++count_;
  return true;
}

void Hud::setReach(float reach) { reach_ = clamp(reach, 0, 1); }
float Hud::reachScale() const { return powf(s_.maxReach, reach_); }

float Hud::passedLimit() const {
  // Eases in, so the first nudge of reach doesn't drop the shop beside you.
  return nearLimit() * 0.25f * clamp(reach_ * 4.0f, 0, 1);
}

void Hud::zoomIn() {
  if (hidden_) return;
  if (focus_ < 0) {
    if (candidate_ >= 0) focusOn(candidate_);
    return;
  }
  const Place& p = places_[focus_];
  if (page_ == Summary && p.hasHours) page_ = Times;
  else if (page_ < Menu && p.hasMenu) page_ = Menu;
  else page_ = Route;
}

void Hud::back() {
  if (focus_ < 0) return;
  const Place& p = places_[focus_];
  if (page_ == Summary) {
    dismissed_ = focus_;  // or it would focus again half a second later
    unfocus();
  } else if (page_ == Route && p.hasMenu) page_ = Menu;
  else if (page_ > Times && p.hasHours) page_ = Times;
  else page_ = Summary;
}

void Hud::setHidden(bool hidden) {
  hidden_ = hidden;
  if (hidden) unfocus();
}

void Hud::focusOn(int place) {
  focus_ = place;
  page_ = Summary;
  candidate_ = -1;
  dwellTime_ = 0;
}

void Hud::unfocus() {
  focus_ = -1;
  page_ = Summary;
  candidate_ = -1;
  dwellTime_ = 0;
}

float Hud::dwellProgress() const {
  return candidate_ < 0 ? 0 : clamp(dwellTime_ / s_.dwell, 0, 1);
}

void Hud::update(float seconds, const Pose& pose, int minute) {
  project(pose);
  arrange(seconds);
  updateFocus(seconds);
  publish(seconds, minute);
}

// Where each place falls on the screen, and how much of it to show.
void Hud::project(const Pose& pose) {
  const float focal = screen_.width / 2 / tanf(screen_.fov / 2 / kDegrees);
  const float pitch = pose.pitch / kDegrees;
  for (int i = 0; i < count_; ++i) {
    const Place& p = places_[i];
    Tracked& t = tracked_[i];
    const float east = p.east - pose.east, north = p.north - pose.north;
    t.distance = sqrtf(east * east + north * north);
    t.angle = wrap(atan2f(east, north) * kDegrees - pose.heading);

    const float a = t.angle / kDegrees;
    const float depth = cosf(a) * cosf(pitch);
    t.inView = depth > 0.05f;
    if (t.inView) {
      t.anchorX = screen_.width / 2 + focal * sinf(a) / depth;
      t.anchorY = screen_.height / 2 + focal * tanf(pitch);
      t.inView = t.anchorX >= 0 && t.anchorX <= screen_.width;
    }
    t.reachable = t.distance >= passedLimit() && (wanted_ == AnyKind || wanted_ == p.kind || (wanted_ == Adverts && p.advert));
    t.detail = !t.reachable || t.distance >= middleLimit() ? Dot
               : t.distance >= nearLimit()                 ? Name
                                                           : Full;
  }
}

// Give the most useful places a spot each, without letting labels overlap.
// Full labels hang below the horizon, names stand above it, dots sit on it.
void Hud::arrange(float seconds) {
  int order[kMaxPlaces];
  float score[kMaxPlaces];
  int n = 0;
  more_ = 0;

  for (int i = 0; i < count_; ++i) {
    Tracked& t = tracked_[i];
    const bool wasPlaced = t.placed;
    t.placed = false;
    if (!t.inView || t.detail == Dot || i == focus_) continue;
    // Near places first, and those you are facing. On a busy street, nearest
    // alone would label the shops beside you and leave the centre empty.
    // Staying put is worth a little, so labels don't flicker as you turn.
    const float value = t.distance / nearLimit() + fabsf(t.angle) / 25.0f -
                        (wasPlaced ? 0.25f : 0.0f);
    int at = n++;
    for (; at > 0 && score[at - 1] > value; --at) {
      score[at] = score[at - 1];
      order[at] = order[at - 1];
    }
    score[at] = value;
    order[at] = i;
  }

  const float line = screen_.line, gap = line * 0.4f, clear = line * 1.4f;
  int shown = 0;
  for (int k = 0; k < n; ++k) {
    Tracked& t = tracked_[order[k]];
    const bool full = t.detail == Full;
    // Room for the icon, and for the distance when it shares the line.
    t.w = places_[order[k]].nameWidth + line * (full ? 2.4f : 5.2f);
    t.h = line * (full ? 2.7f : 1.5f);
    t.x = clamp(t.anchorX - t.w / 2, 0, screen_.width > t.w ? screen_.width - t.w : 0);

    for (int lane = 0; lane < kLanes && shown < s_.maxLabels && !t.placed; ++lane) {
      const float offset = full ? clear + lane * (t.h + gap) : -clear - t.h - lane * (t.h + gap);
      bool free = true;
      for (int j = 0; j < k && free; ++j) {
        const Tracked& o = tracked_[order[j]];
        free = !o.placed || !overlaps(t.x, t.w + gap, o.x, o.w + gap) ||
               !overlaps(offset, t.h, o.targetOffset, o.h);
      }
      if (!free) continue;
      t.placed = true;
      t.targetOffset = offset;
      ++shown;
    }
    if (!t.placed) {
      ++more_;
      continue;
    }
    if (t.glow < 0.02f) t.offset = t.targetOffset;  // new: appear in place
    t.offset += (t.targetOffset - t.offset) * (1 - expf(-seconds * 10));
  }
}

// Degrees between where the wearer points and a label. Turning counts most.
// Looking up or down chooses between labels stacked in the same direction.
float Hud::aimError(const Tracked& t) const {
  const float top = t.anchorY + t.targetOffset, centre = screen_.height / 2;
  const float miss = top > centre ? top - centre : top + t.h < centre ? centre - top - t.h : 0;
  return fabsf(t.angle) + 0.35f * miss * screen_.fov / screen_.width;
}

void Hud::updateFocus(float seconds) {
  if (hidden_) return;

  if (dismissed_ >= 0 && fabsf(tracked_[dismissed_].angle) > s_.focusAngle) dismissed_ = -1;

  if (focus_ >= 0) {
    const Tracked& t = tracked_[focus_];
    if (page_ != Summary) {  // opened on purpose: hold it while the head wanders
      if (fabsf(t.angle) > s_.letGoAngle) unfocus();
      return;
    }
    if (fabsf(t.angle) > s_.focusAngle * 1.7f || !t.reachable || t.detail == Dot) unfocus();
  }

  int best = -1;
  float bestError = focus_ >= 0 ? aimError(tracked_[focus_]) - s_.switchMargin : 1e9f;
  for (int i = 0; i < count_; ++i) {
    const Tracked& t = tracked_[i];
    if (!t.placed || i == dismissed_ || i == focus_ || fabsf(t.angle) > s_.focusAngle) continue;
    const float error = aimError(t);
    if (error < bestError) {
      best = i;
      bestError = error;
    }
  }
  if (best != candidate_) dwellTime_ = 0;
  candidate_ = best;
  if (best < 0) return;
  dwellTime_ += seconds;
  if (dwellTime_ >= s_.dwell) focusOn(best);
}

void Hud::placeCard(int minute) {
  const Tracked& t = tracked_[focus_];
  const float line = screen_.line;
  card_.w = clamp(line * 17, 0, screen_.width - line);
  card_.h = line * (page_ == Summary ? (places_[focus_].advert ? 6.9f : 5.5f) : page_ == Menu ? 9.7f : page_ == Times ? 8.7f : 7.7f);
  const float half = line / 2;
  // An opened card may outlive its place being on screen, so keep it in view.
  const float anchor = t.inView ? t.anchorX : t.angle < 0 ? 0 : screen_.width;
  card_.x = clamp(anchor - card_.w / 2, half, screen_.width - card_.w - half);
  card_.y = clamp(t.anchorY + line * 1.4f, half, screen_.height - card_.h - half);
  card_.anchorX = anchor;
  card_.anchorY = t.anchorY;
  card_.distance = t.distance;
  card_.open = isOpen(places_[focus_], minute);
}

void Hud::publish(float seconds, int minute) {
  if (focus_ >= 0) placeCard(minute);
  const float ease = 1 - expf(-seconds * 8);
  labelCount_ = 0;
  for (int i = 0; i < count_; ++i) {
    Tracked& t = tracked_[i];
    const bool open = isOpen(places_[i], minute);
    const bool dot = t.detail == Dot;
    const float y = dot ? t.anchorY : t.anchorY + t.offset;

    float target = 0;
    if (!hidden_ && t.inView && i != focus_ && (dot || t.placed)) {
      target = !t.reachable ? 0.25f : open ? 1.0f : 0.45f;
      if (focus_ >= 0) {
        target *= 0.35f;  // the rest dims
        if (!dot && overlaps(t.x, t.w, card_.x, card_.w) && overlaps(y, t.h, card_.y, card_.h))
          target = 0;     // see-through screens can't cover one label with another
      }
    }
    t.glow = t.inView ? t.glow + (target - t.glow) * ease : 0;
    if (t.glow < 0.02f || i == focus_ || !(dot || t.placed)) continue;

    Label& l = labels_[labelCount_++];
    l.place = (int16_t)i;
    l.detail = t.detail;
    l.x = dot ? t.anchorX : t.x;
    l.y = y;
    l.w = dot ? 0 : t.w;
    l.h = dot ? 0 : t.h;
    l.anchorX = t.anchorX;
    l.anchorY = t.anchorY;
    l.glow = t.glow;
    l.distance = t.distance;
    l.open = open;
  }
}

}  // namespace hud
