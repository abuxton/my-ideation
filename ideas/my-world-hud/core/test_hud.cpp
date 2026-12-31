// Tests for the scan, focus, zoom, range and line of sight rules. Run with: make test
#include <cmath>
#include <cstdio>

#include "Hud.h"

using namespace hud;

static int failures = 0, checks = 0;
#define CHECK(cond)                                                 \
  do {                                                              \
    ++checks;                                                       \
    if (!(cond)) {                                                  \
      ++failures;                                                   \
      std::printf("  FAIL %s:%d  %s\n", __FILE__, __LINE__, #cond); \
    }                                                               \
  } while (0)

static const int kNoon = 12 * 60;

// A place `metres` away on a compass bearing from the origin.
static Place at(float bearing, float metres, Kind kind = Food) {
  Place p = {};
  p.east = metres * std::sin(bearing / 57.29578f);
  p.north = metres * std::cos(bearing / 57.29578f);
  p.kind = kind;
  p.spanCount = 1;
  p.spans[0] = {9 * 60, 17 * 60};
  p.hasHours = p.hasMenu = true;
  p.nameWidth = 80;
  p.height = 3;
  p.radius = 0.5f;
  p.sources = 1;
  return p;
}

static Hud make() {
  Hud h;
  h.setScreen({1280, 720, 70, 18});
  return h;
}

static void look(Hud& h, float heading, float seconds = 1, float pitch = 0, int minute = kNoon) {
  for (float t = 0; t < seconds; t += 0.02f) h.update(0.02f, {0, 0, heading, pitch}, minute);
}

static const Label* find(const Hud& h, int place) {
  for (int i = 0; i < h.labelCount(); ++i)
    if (h.labels()[i].place == place) return &h.labels()[i];
  return nullptr;
}

static void size_and_detail_follow_distance() {
  Hud h = make();
  h.addPlace(at(-20, 30));
  h.addPlace(at(20, 300));
  h.addPlace(at(10, 900));
  h.addPlace(at(180, 50));
  look(h, 0);
  CHECK(find(h, 0) && find(h, 0)->detail == Full);
  CHECK(find(h, 1) && find(h, 1)->detail == Name);
  CHECK(!find(h, 2));  // out of range
  CHECK(!find(h, 3));  // behind you
  CHECK(find(h, 0)->x < 640 && find(h, 1)->x > 640);
  h.setRange(0, 1000);
  look(h, 0);
  CHECK(find(h, 0) && find(h, 1) && find(h, 2));
  CHECK(find(h, 0)->size > find(h, 1)->size && find(h, 1)->size > find(h, 2)->size);
  CHECK(find(h, 0)->h > find(h, 1)->h && find(h, 1)->h > find(h, 2)->h);
}

static void a_skyline_keeps_every_anchor() {
  Hud h = make();
  for (int i = 0; i < 40; ++i) h.addPlace(at(-30 + i * 1.5f, 100 + i * 100));
  h.setRange(0, 6000);
  look(h, 12, 0.4f);
  int dots = 0, labels = 0, inView = 0;
  for (int i = 0; i < 40; ++i) inView += std::fabs(-30 + i * 1.5f - 12) < 34;
  float last = 2;
  for (int i = 0; i < h.labelCount(); ++i) {
    const Label& l = h.labels()[i];
    (l.detail == Dot ? dots : labels)++;
    CHECK(l.size < last);  // each one further away, so smaller
    last = l.size;
  }
  CHECK(labels > 3 && labels <= 7);
  CHECK(dots + labels >= inView);
  look(h, 12);  // the card hides labels, but never a place's anchor
  CHECK(h.focus() >= 0 && h.labelCount() + 1 >= inView);
}

static void heading_wraps_past_north() {
  Hud h = make();
  h.addPlace(at(1, 50));
  look(h, 359);
  CHECK(h.focus() == 0);
  look(h, 719);
  CHECK(h.focus() == 0);
}

static void focus_needs_a_steady_look() {
  Hud h = make();
  h.addPlace(at(0, 50));
  h.addPlace(at(20, 50));
  look(h, 0, 0.3f);
  CHECK(h.focus() == -1 && h.candidate() == 0);
  CHECK(h.dwellProgress() > 0.4f && h.dwellProgress() < 0.8f);
  look(h, 0, 0.4f);
  CHECK(h.focus() == 0);
  CHECK(find(h, 1) && find(h, 1)->glow < 1);  // the rest dims
  look(h, 5, 1);
  CHECK(h.focus() == 0);  // a small wobble keeps it
  look(h, 10, 0.1f);
  CHECK(h.focus() == -1);
}

static void sweeping_past_does_not_focus() {
  Hud h = make();
  h.addPlace(at(0, 50));
  for (float a = -40; a < 40; a += 0.6f) {  // 30 degrees a second
    h.update(0.02f, {0, 0, a, 0}, kNoon);
    CHECK(h.focus() == -1);
  }
}

static void zoom_steps_in_and_out() {
  Hud h = make();
  h.addPlace(at(0, 50));
  look(h, 0);
  CHECK(h.page() == Summary);
  h.zoomIn(); CHECK(h.page() == Times);
  h.zoomIn(); CHECK(h.page() == Menu);
  h.zoomIn(); CHECK(h.page() == Route);
  h.zoomIn(); CHECK(h.page() == Route);
  h.back(); CHECK(h.page() == Menu);
  h.back(); CHECK(h.page() == Times);
  h.back(); CHECK(h.page() == Summary);
  h.back(); CHECK(h.focus() == -1);
  look(h, 0);
  CHECK(h.focus() == -1);  // dismissed, so it stays gone
  look(h, 10);
  look(h, 0);
  CHECK(h.focus() == 0);   // until you look away and back
}

static void zoom_skips_what_a_place_lacks() {
  Hud h = make();
  Place park = at(0, 50, Park);
  park.hasHours = park.hasMenu = false;
  h.addPlace(park);
  Place shop = at(90, 50, Shop);
  shop.hasMenu = false;
  h.addPlace(shop);
  look(h, 0);
  h.zoomIn(); CHECK(h.page() == Route);
  h.back(); CHECK(h.page() == Summary);
  look(h, 90);
  CHECK(h.focus() == 1);
  h.zoomIn(); CHECK(h.page() == Times);
  h.zoomIn(); CHECK(h.page() == Route);
  h.back(); CHECK(h.page() == Times);
}

static void a_tap_focuses_without_waiting() {
  Hud h = make();
  h.addPlace(at(0, 50));
  look(h, 0, 0.1f);
  h.zoomIn();
  CHECK(h.focus() == 0 && h.page() == Summary);
}

static void an_opened_card_survives_a_wandering_head() {
  Hud h = make();
  h.addPlace(at(0, 50));
  h.addPlace(at(15, 50));
  look(h, 0);
  h.zoomIn();
  look(h, 15);
  CHECK(h.focus() == 0 && h.page() == Times);
  look(h, 30, 0.1f);
  CHECK(h.focus() == -1);
}

static void range_chooses_near_or_far() {
  Hud h = make();
  h.addPlace(at(0, 40));
  h.addPlace(at(0, 1500));
  look(h, 0);
  CHECK(h.focus() == 0 && !find(h, 1));
  h.setRange(1000, 5000);
  look(h, 0);
  CHECK(h.focus() == 1 && !find(h, 0));  // same direction, further out
  h.setRange(0, 500);
  look(h, 0);
  CHECK(h.focus() == 0);
}

static void a_source_can_be_switched_off() {
  Hud h = make();
  Place both = at(0, 40), mapOnly = at(20, 40);
  both.sources = 1 | 2;
  h.addPlace(both);
  h.addPlace(mapOnly);
  look(h, 0);
  CHECK(h.focus() == 0 && find(h, 1));
  h.useSources(2);
  look(h, 0);
  CHECK(h.focus() == 0 && !find(h, 1));  // still known from its other source
  h.useSources(4);
  look(h, 0);
  CHECK(h.focus() == -1 && h.labelCount() == 0);
}

static void looking_up_picks_the_label_above() {
  Hud h = make();
  h.addPlace(at(0, 50));    // hangs below the horizon
  h.addPlace(at(0, 90));    // hidden, so it stands above
  h.addWall({-20, 60, 20, 60, 8});
  look(h, 0, 1, -6);
  CHECK(h.focus() == 0);
  look(h, 0, 1, 8);
  CHECK(h.focus() == 1);
}

static void what_buildings_hide_goes_above_the_horizon() {
  Hud h = make();
  h.addPlace(at(-20, 50));
  h.addPlace(at(20, 50));               // behind a wall
  h.addPlace(at(20, 30));               // in front of the same wall
  Place tower = at(12, 90);             // tall enough to see over it
  tower.height = 40;
  h.addPlace(tower);
  Place away = at(-10, 90);             // off the map, so never claimed as visible
  away.height = 0;
  h.addPlace(away);
  h.addWall({0, 40, 40, 32, 8});
  look(h, 0);
  const bool seen[] = {true, false, true, true, false};
  for (int i = 0; i < 5; ++i) {
    const Label* l = find(h, i);
    CHECK(l && l->inSight == seen[i]);
    if (l) CHECK(seen[i] ? l->y > l->anchorY : l->y + l->h < l->anchorY);
  }
  for (float t = 0; t < 1; t += 0.02f) h.update(0.02f, {30, 45, 0, 0}, kNoon);  // walk round it
  CHECK(find(h, 1) == nullptr || find(h, 1)->inSight);
}

static void a_wall_is_not_hidden_by_itself() {
  Hud h = make();
  Place p = at(0, 50);
  p.radius = 6;
  h.addPlace(p);
  h.addWall({-5, 46, 5, 46, 8});
  look(h, 0);
  CHECK(h.focus() == 0 && h.card().inSight);
}

static void zooming_out_keeps_anchors_and_sides() {
  Hud h = make();
  h.addPlace(at(-20, 60));
  h.addPlace(at(15, 90));
  h.addWall({0, 70, 60, 70, 8});
  look(h, 0);
  CHECK(std::fabs(find(h, 0)->anchorY - 360) < 0.5f);  // on the horizon
  CHECK(h.camera().up < 2);

  h.setLift(1);
  float lastX = find(h, 0)->anchorX;
  for (int i = 0; i < 150; ++i) {
    h.update(0.02f, {0, 0, 0, 0}, kNoon);
    const Label *a = find(h, 0), *b = find(h, 1);
    CHECK(a && b && a->inSight && !b->inSight);       // same colour all the way
    if (!a || !b) return;
    CHECK(std::fabs(a->anchorX - lastX) < 60);         // glides, never jumps
    lastX = a->anchorX;
    CHECK(a->anchorX < b->anchorX);
  }
  CHECK(std::fabs(h.camera().pitch + 90) < 0.1f && h.camera().up > 300);
  CHECK(find(h, 0)->anchorY > find(h, 1)->anchorY);    // further away is further up

  h.setLift(0);
  look(h, 0, 3);
  CHECK(h.camera().up < 2 && std::fabs(find(h, 0)->anchorY - 360) < 0.5f);
}

static void a_place_picked_from_above_is_held_to_the_street() {
  Hud h = make();
  h.addPlace(at(60, 50));
  h.setLift(1);
  look(h, 0, 3);
  h.pick(0);
  look(h, 0, 1);
  CHECK(h.focus() == 0);
  h.setLift(0);
  look(h, 0, 3);
  CHECK(h.focus() == 0);   // still off to the right
  look(h, 60);
  CHECK(h.focus() == 0);
  look(h, 0, 0.1f);
  CHECK(h.focus() == -1);  // now the usual rules apply
}

static void zooming_out_keeps_only_an_opened_card() {
  Hud h = make();
  h.addPlace(at(0, 110));
  look(h, 0);
  CHECK(h.focus() == 0);
  h.setLift(1);
  look(h, 0, 4);
  CHECK(h.focus() == -1);  // only glanced at, and nothing focuses by itself up here
  h.setLift(0);
  look(h, 0, 4);
  h.zoomIn();
  CHECK(h.focus() == 0 && h.page() == Times);
  h.setLift(1);
  look(h, 0, 4);
  CHECK(h.focus() == 0 && h.page() == Times);
}

static void labels_stay_few_and_apart() {
  Hud h = make();
  for (int i = 0; i < 30; ++i) h.addPlace(at(-30 + i * 2, 30 + i * 14));
  for (float a = -20; a < 20; a += 0.5f) {
    h.update(0.02f, {0, 0, a, 0}, kNoon);
    int shown = 0;
    for (int i = 0; i < h.labelCount(); ++i) shown += h.labels()[i].detail != Dot;
    CHECK(shown <= 7);
  }
  CHECK(h.moreCount() > 0);
  h.setHidden(true); look(h, 60); h.setHidden(false);
  look(h, -25, 0.4f);
  look(h, -25, 3);
  for (int i = 0; i < h.labelCount(); ++i)
    for (int j = 0; j < i; ++j) {
      const Label &a = h.labels()[i], &b = h.labels()[j];
      if (a.detail == Dot || b.detail == Dot) continue;
      CHECK(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
    }
}

static void adverts_never_outrank() {
  Hud plain = make(), paid = make();
  for (int i = 0; i < 20; ++i) {
    Place p = at(-30 + i * 3, 30 + (i * 37) % 200);
    plain.addPlace(p);
    p.advert = i % 2;
    paid.addPlace(p);
  }
  look(plain, 0, 0.4f);  // before a card opens, as an advert's card is taller
  look(paid, 0, 0.4f);
  CHECK(plain.candidate() == paid.candidate() && plain.labelCount() == paid.labelCount());
  for (int i = 0; i < plain.labelCount(); ++i)
    CHECK(plain.labels()[i].place == paid.labels()[i].place);
}

static void looking_for_one_kind_quiets_the_rest() {
  Hud h = make();
  h.addPlace(at(0, 40, Shop));
  h.addPlace(at(3, 90, Coffee));
  h.lookFor(Coffee);
  look(h, 0);
  CHECK(h.focus() == 1);
  CHECK(find(h, 0) && find(h, 0)->detail == Dot);
}

static void looking_for_adverts() {
  Hud h = make();
  h.addPlace(at(0, 40));
  Place p = at(3, 90);
  p.advert = true;
  h.addPlace(p);
  h.lookFor(Adverts);
  look(h, 0);
  CHECK(h.focus() == 1);
  CHECK(find(h, 0) && find(h, 0)->detail == Dot);
}

static void a_busy_street_still_labels_what_you_face() {
  Hud h = make();
  for (int i = 0; i < 20; ++i) h.addPlace(at((i % 2 ? 1 : -1) * (12 + i), 15 + i));
  h.addPlace(at(0, 95));
  look(h, 0);
  CHECK(h.focus() == 20);
}

static void opening_times() {
  Place p = at(0, 50);
  CHECK(!isOpen(p, 8 * 60 + 59) && isOpen(p, 9 * 60) && !isOpen(p, 17 * 60));
  p.spans[0] = {18 * 60, 2 * 60};
  CHECK(isOpen(p, 23 * 60) && isOpen(p, 60) && !isOpen(p, 2 * 60) && !isOpen(p, kNoon));
  p.spanCount = 2;  // shut between lunch and dinner
  p.spans[0] = {12 * 60, 15 * 60};
  p.spans[1] = {17 * 60, 21 * 60};
  CHECK(isOpen(p, 13 * 60) && !isOpen(p, 16 * 60) && isOpen(p, 18 * 60));
  p.spanCount = 0;
  CHECK(!isOpen(p, kNoon));
  p.hasHours = false;
  CHECK(isOpen(p, kNoon));

  Hud h = make();
  h.addPlace(at(-20, 50));
  look(h, 0, 1, 0, 20 * 60);
  CHECK(find(h, 0) && !find(h, 0)->open);
  CHECK(find(h, 0)->glow > 0.2f && find(h, 0)->glow < 0.6f);  // dimmed, not hidden
}

static void one_action_hides_everything() {
  Hud h = make();
  h.addPlace(at(0, 50));
  h.addPlace(at(20, 900));
  look(h, 0);
  h.setHidden(true);
  look(h, 0);
  CHECK(h.focus() == -1 && h.labelCount() == 0);
  h.zoomIn();
  CHECK(h.focus() == -1);
}

static void cards_fit_every_screen() {
  const Screen screens[] = {{1280, 720, 70, 18}, {240, 320, 50, 12}, {256, 256, 20, 12}};
  for (const Screen& s : screens)
    for (float pitch = -30; pitch <= 30; pitch += 30)
      for (int zoom = 0; zoom < 4; ++zoom) {
        Hud h;
        h.setScreen(s);
        h.addPlace(at(0, 50));
        look(h, 0);
        for (int i = 0; i < zoom; ++i) h.zoomIn();
        look(h, 0, 0.1f, pitch);
        const Card& c = h.card();
        CHECK(h.focus() == 0);
        CHECK(c.x >= 0 && c.y >= 0 && c.x + c.w <= s.width && c.y + c.h <= s.height);
      }
}

int main() {
  size_and_detail_follow_distance();
  a_skyline_keeps_every_anchor();
  heading_wraps_past_north();
  focus_needs_a_steady_look();
  sweeping_past_does_not_focus();
  zoom_steps_in_and_out();
  zoom_skips_what_a_place_lacks();
  a_tap_focuses_without_waiting();
  an_opened_card_survives_a_wandering_head();
  range_chooses_near_or_far();
  a_source_can_be_switched_off();
  looking_up_picks_the_label_above();
  what_buildings_hide_goes_above_the_horizon();
  a_wall_is_not_hidden_by_itself();
  zooming_out_keeps_anchors_and_sides();
  a_place_picked_from_above_is_held_to_the_street();
  zooming_out_keeps_only_an_opened_card();
  labels_stay_few_and_apart();
  adverts_never_outrank();
  looking_for_one_kind_quiets_the_rest();
  looking_for_adverts();
  a_busy_street_still_labels_what_you_face();
  opening_times();
  one_action_hides_everything();
  cards_fit_every_screen();
  std::printf("%d checks, %d failed\n", checks, failures);
  return failures ? 1 : 0;
}
