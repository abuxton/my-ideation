#include "Hud.h"

#include <math.h>

namespace hud {

static const float kDegrees = 57.29578f;
static const float kEye = 1.7f;       // metres. Anchors sit here, so on the horizon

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
  sightKnown_ = false;
  tracked_[count_] = Tracked();
  ++count_;
  return true;
}

bool Hud::addWall(const Wall& w) {
  if (wallCount_ == kMaxWalls) return false;
  walls_[wallCount_++] = w;
  sightKnown_ = false;
  return true;
}

void Hud::setLift(float lift) {
  liftTarget_ = clamp(lift, 0, 1);
  if (liftTarget_ <= 0 || focus_ < 0 || picked_) return;
  if (page_ == Summary) unfocus();  // only glanced at, and it would cover the view
  else picked_ = true;              // opened on purpose: hold it through the zoom
}

void Hud::pick(int place) {
  if (hidden_ || place < 0 || place >= count_) return;
  focusOn(place);
  picked_ = true;
}

void Hud::setRange(float nearest, float farthest) {
  nearest_ = nearest < 0 ? 0 : nearest;
  farthest_ = farthest > nearest_ + 1 ? farthest : nearest_ + 1;
}

// By ratio rather than metres, as distance looks: 20 m to 40 m matters as much
// as 1 km to 2 km.
float Hud::depthInRange(float distance) const {
  const float from = nearest_ > 15 ? nearest_ : 15;
  const float to = farthest_ > from * 1.5f ? farthest_ : from * 1.5f;
  return clamp(logf((distance > 1 ? distance : 1) / from) / logf(to / from), 0, 1);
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
  picked_ = false;
  page_ = Summary;
  candidate_ = -1;
  dwellTime_ = 0;
}

void Hud::unfocus() {
  focus_ = -1;
  picked_ = false;
  page_ = Summary;
  candidate_ = -1;
  dwellTime_ = 0;
}

float Hud::dwellProgress() const {
  return candidate_ < 0 ? 0 : clamp(dwellTime_ / s_.dwell, 0, 1);
}

void Hud::update(float seconds, const Pose& pose, int minute) {
  moveCamera(seconds, pose);
  updateSight(pose);
  project(pose);
  arrange(seconds);
  updateFocus(seconds);
  publish(seconds, minute);
}

// Zooming out lifts the camera behind the wearer, then over the street ahead,
// looking straight down. It keeps facing the way they face.
void Hud::moveCamera(float seconds, const Pose& pose) {
  const float step = seconds / 1.8f;
  lift_ += clamp(liftTarget_ - lift_, -step, step);

  // Straight above, a longer range needs more height to fit it in.
  const float wide = farthest_ > 500 ? farthest_ / 500 : 1;
  const bool upper = lift_ > 0.5f;
  float t = upper ? lift_ * 2 - 1 : lift_ * 2;
  t = t * t * (3 - 2 * t);
  const float up0 = upper ? s_.raisedUp : kEye, up1 = upper ? s_.aboveUp * wide : s_.raisedUp;
  const float ahead0 = upper ? -s_.raisedBack : 0, ahead1 = upper ? s_.aboveAhead * wide : -s_.raisedBack;
  const float pitch0 = upper ? s_.raisedPitch : pose.pitch, pitch1 = upper ? -90.0f : s_.raisedPitch;

  const float ahead = ahead0 + (ahead1 - ahead0) * t, a = pose.heading / kDegrees;
  camera_.east = pose.east + sinf(a) * ahead;
  camera_.north = pose.north + cosf(a) * ahead;
  camera_.up = up0 * powf(up1 / up0, t);  // even steps in scale, not in metres
  camera_.heading = pose.heading;
  camera_.pitch = pitch0 + (pitch1 - pitch0) * t;
}

// In sight means in sight from the street, however far the view is zoomed out.
void Hud::updateSight(const Pose& pose) {
  const float e = pose.east - sightEast_, n = pose.north - sightNorth_;
  if (sightKnown_ && e * e + n * n < 0.25f) return;  // it only changes as you walk
  for (int i = 0; i < count_; ++i) tracked_[i].inSight = canSee(pose, places_[i]);
  sightEast_ = pose.east;
  sightNorth_ = pose.north;
  sightKnown_ = true;
}

bool Hud::canSee(const Pose& pose, const Place& p) const {
  if (p.height <= 0) return false;
  const float dx = p.east - pose.east, dy = p.north - pose.north;
  const float length = sqrtf(dx * dx + dy * dy);
  for (int i = 0; i < wallCount_; ++i) {
    const Wall& w = walls_[i];
    const float wx = w.east2 - w.east1, wy = w.north2 - w.north1;
    const float cross = dx * wy - dy * wx;
    if (fabsf(cross) < 1e-6f) continue;
    const float ox = w.east1 - pose.east, oy = w.north1 - pose.north;
    const float along = (ox * wy - oy * wx) / cross;    // 0 at the eye, 1 at the place
    const float across = (ox * dy - oy * dx) / cross;   // 0 to 1 along the wall
    if (along <= 0 || across < 0 || across > 1 || along * length > length - p.radius) continue;
    if (kEye + (p.height - kEye) * along < w.height) return false;
  }
  return true;
}

// Where each place falls on the screen, and how much of it to show. The anchor
// is one fixed point in the world, so it holds from the street to overhead.
void Hud::project(const Pose& pose) {
  const float focal = screen_.width / 2 / tanf(screen_.fov / 2 / kDegrees);
  const float a = camera_.heading / kDegrees, b = camera_.pitch / kDegrees;
  const float sa = sinf(a), ca = cosf(a), sb = sinf(b), cb = cosf(b);
  for (int i = 0; i < count_; ++i) {
    const Place& p = places_[i];
    Tracked& t = tracked_[i];
    float east = p.east - pose.east, north = p.north - pose.north;
    t.distance = sqrtf(east * east + north * north);
    t.angle = wrap(atan2f(east, north) * kDegrees - pose.heading);

    east = p.east - camera_.east;
    north = p.north - camera_.north;
    const float up = kEye - camera_.up, ahead = east * sa + north * ca;
    const float depth = ahead * cb + up * sb;
    t.inView = depth > 0.05f * t.distance && depth > 0.1f;
    if (t.inView) {
      const float x = focal * (east * ca - north * sa) / depth;
      const float y = -focal * (up * cb - ahead * sb) / depth;
      t.anchorX = screen_.width / 2 + x;
      t.anchorY = screen_.height / 2 + y;
      t.inView = t.anchorX >= 0 && t.anchorX <= screen_.width &&
                 (!raised() || (t.anchorY >= 0 && t.anchorY <= screen_.height));
      t.aim = raised() ? sqrtf(x * x + y * y) * screen_.fov / screen_.width : fabsf(t.angle);
    } else {
      t.aim = 180;
    }
    t.exposed = t.distance >= nearest_ && t.distance <= farthest_ && (p.sources & sources_);
    t.wanted = wanted_ == AnyKind || wanted_ == p.kind || (wanted_ == Adverts && p.advert);
    t.size = 1 - (1 - s_.smallest) * depthInRange(t.distance);
    t.detail = !t.exposed || !t.wanted                   ? Dot
               : t.size < s_.fullSize || raised()        ? Name
                                                         : Full;
  }
}

// Give the most useful places a spot each, without letting labels overlap.
// Places in sight hang below the horizon. Places hidden by buildings stand
// above it. Zoomed out, labels sit beside their anchors, clear of the street.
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
    // A place you can see is worth more than one you can't. Staying put is
    // worth a little, so labels don't flicker as you turn.
    const float value = depthInRange(t.distance) + t.aim / 25.0f + (t.inSight ? 0 : 0.4f) -
                        (wasPlaced ? 0.25f : 0.0f);
    int at = n++;
    for (; at > 0 && score[at - 1] > value; --at) {
      score[at] = score[at - 1];
      order[at] = order[at - 1];
    }
    score[at] = value;
    order[at] = i;
  }

  const float line = screen_.line, gap = line * 0.4f, beside = clamp(lift_ * 2, 0, 1);
  const int most = raised() ? s_.maxLabelsAbove : s_.maxLabels;
  int shown = 0;
  for (int k = 0; k < n; ++k) {
    Tracked& t = tracked_[order[k]];
    const bool full = t.detail == Full;
    // Room for the icon, and for the distance when it shares the line.
    t.w = t.size * (places_[order[k]].nameWidth + line * (full ? 2.4f : 5.2f));
    t.h = t.size * line * (full ? 2.7f : 1.5f);
    const float clear = line * 1.4f * (1 - beside) - t.h / 2 * beside, room = clear + line * 9.0f;
    const float aside = (t.w / 2 + line * 1.2f) * beside * (t.angle < 0 ? -1 : 1);
    t.x = clamp(t.anchorX - t.w / 2 + aside, 0, screen_.width > t.w ? screen_.width - t.w : 0);

    // Start beside the horizon and step past whatever is in the way.
    float out = clear;
    for (bool moved = true; moved && shown < most && out + t.h <= room;) {
      moved = false;
      t.placed = false;
      t.targetOffset = t.inSight ? out : -out - t.h;
      const float y = t.anchorY + t.targetOffset;
      if (raised() && (y < 0 || y + t.h > screen_.height)) break;
      for (int j = 0; j < k && !moved; ++j) {
        const Tracked& o = tracked_[order[j]];
        const float oy = o.anchorY + o.targetOffset;
        if (!o.placed || !overlaps(t.x, t.w + gap, o.x, o.w + gap) ||
            !overlaps(y, t.h + gap * 0.9f, oy, o.h + gap * 0.9f))
          continue;
        out = t.inSight ? oy + o.h + gap - t.anchorY : t.anchorY - oy + gap;
        moved = true;
      }
      t.placed = !moved;
    }
    if (!t.placed) {
      ++more_;
      continue;
    }
    ++shown;
    if (t.glow < 0.02f) t.offset = t.targetOffset;  // new: appear in place
    t.offset += (t.targetOffset - t.offset) * (1 - expf(-seconds * 10));
  }
}

// Degrees between where the wearer points and a label. Turning counts most.
// Looking up or down chooses between labels stacked in the same direction.
float Hud::aimError(const Tracked& t) const {
  if (raised()) return t.aim;
  const float top = t.anchorY + t.targetOffset, centre = screen_.height / 2;
  const float miss = top > centre ? top - centre : top + t.h < centre ? centre - top - t.h : 0;
  return t.aim + 0.35f * miss * screen_.fov / screen_.width;
}

void Hud::updateFocus(float seconds) {
  if (hidden_) return;

  if (dismissed_ >= 0 && tracked_[dismissed_].aim > s_.focusAngle) dismissed_ = -1;

  if (focus_ >= 0) {
    const Tracked& t = tracked_[focus_];
    if (t.detail == Dot && page_ == Summary) return unfocus();  // ranged or filtered out
    if (picked_) {  // held through the zoom, until you are back and facing it
      if (raised() || liftTarget_ > 0 || t.aim > s_.focusAngle) return;
      picked_ = false;
    }
    if (page_ != Summary) {  // opened on purpose: hold it while the head wanders
      if (t.aim > s_.letGoAngle) unfocus();
      return;
    }
    if (t.aim > s_.focusAngle * 1.7f) unfocus();
  }

  if (raised()) {  // from above, places are picked, not looked at
    candidate_ = -1;
    return;
  }
  int best = -1;
  float bestError = focus_ >= 0 ? aimError(tracked_[focus_]) - s_.switchMargin : 1e9f;
  for (int i = 0; i < count_; ++i) {
    const Tracked& t = tracked_[i];
    if (!t.placed || i == dismissed_ || i == focus_ || t.aim > s_.focusAngle) continue;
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
  card_.h = line * (page_ == Summary ? (places_[focus_].advert ? 8.2f : 6.8f) : page_ == Menu ? 9.7f : page_ == Times ? 8.7f : 7.7f);
  const float half = line / 2;
  // An opened card may outlive its place being on screen, so keep it in view.
  const float anchor = t.inView ? t.anchorX : t.angle < 0 ? 0 : screen_.width;
  card_.x = clamp(anchor - card_.w / 2, half, screen_.width - card_.w - half);
  const float y = t.inSight ? t.anchorY + line * 1.4f : t.anchorY - line * 1.4f - card_.h;
  card_.y = clamp(y, half, screen_.height - card_.h - half);
  card_.anchorX = anchor;
  card_.anchorY = t.inView ? t.anchorY : screen_.height / 2;
  card_.distance = t.distance;
  card_.open = isOpen(places_[focus_], minute);
  card_.inSight = t.inSight;
}

void Hud::publish(float seconds, int minute) {
  if (focus_ >= 0) placeCard(minute);
  const float ease = 1 - expf(-seconds * 8);
  labelCount_ = 0;
  for (int i = 0; i < count_; ++i) {
    Tracked& t = tracked_[i];
    const bool open = isOpen(places_[i], minute);
    // Every place in range keeps its anchor point, labelled or not. See-through
    // screens can't cover one label with another, so one behind the card is a dot.
    const bool dot = !t.placed || (focus_ >= 0 && overlaps(t.x, t.w, card_.x, card_.w) &&
                                   overlaps(t.anchorY + t.offset, t.h, card_.y, card_.h));
    const float aside = screen_.line * 0.6f * (1 - lift_) * (t.inSight ? 1 : -1);
    const float y = t.anchorY + (dot ? aside : t.offset);

    float target = 0;
    if (!hidden_ && t.inView && t.exposed && i != focus_) {
      target = !t.wanted ? 0.25f : open ? 1.0f : 0.45f;
      if (focus_ >= 0) {
        target *= 0.35f;  // the rest dims
        if (overlaps(t.anchorX, 0, card_.x, card_.w) && overlaps(y, 0, card_.y, card_.h)) target = 0;
      }
    }
    t.glow = t.inView ? t.glow + (target - t.glow) * ease : 0;
    if (t.glow < 0.02f || i == focus_) continue;

    Label& l = labels_[labelCount_++];
    l.place = (int16_t)i;
    l.detail = dot ? Dot : t.detail;
    l.x = dot ? t.anchorX : t.x;
    l.y = y;
    l.w = dot ? 0 : t.w;
    l.h = dot ? 0 : t.h;
    l.anchorX = t.anchorX;
    l.anchorY = t.anchorY;
    l.glow = t.glow;
    l.size = t.size;
    l.distance = t.distance;
    l.open = open;
    l.inSight = t.inSight;
  }
}

}  // namespace hud
