// Tests for the scan, focus, zoom and reach rules. Run with: make test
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

static void distance_decides_detail() {
  Hud h = make();
  h.addPlace(at(-20, 50));
  h.addPlace(at(20, 300));
  h.addPlace(at(10, 900));
  h.addPlace(at(180, 50));
  look(h, 0);
  CHECK(find(h, 0) && find(h, 0)->detail == Full);
  CHECK(find(h, 1) && find(h, 1)->detail == Name);
  CHECK(find(h, 2) && find(h, 2)->detail == Dot);
  CHECK(!find(h, 3));  // behind you
  CHECK(find(h, 0)->x < 640 && find(h, 1)->x > 640);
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

static void reach_brings_the_horizon_forward() {
  Hud h = make();
  h.addPlace(at(0, 40));
  h.addPlace(at(0, 1500));
  look(h, 0);
  CHECK(h.focus() == 0);
  h.setReach(1);
  look(h, 0);
  CHECK(h.focus() == 1);  // same direction, further out
  CHECK(find(h, 0) && find(h, 0)->detail == Dot && find(h, 0)->glow < 0.5f);
  h.setReach(0);
  look(h, 0);
  CHECK(h.focus() == 0);
}

static void looking_up_picks_the_label_above() {
  Hud h = make();
  h.addPlace(at(0, 50));    // hangs below the horizon
  h.addPlace(at(0, 300));   // stands above it
  look(h, 0, 1, -6);
  CHECK(h.focus() == 0);
  look(h, 0, 1, 8);
  CHECK(h.focus() == 1);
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
  h.setReach(0); look(h, -25, 0.4f);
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
  look(plain, 0);
  look(paid, 0);
  CHECK(plain.focus() == paid.focus() && plain.labelCount() == paid.labelCount());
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
  distance_decides_detail();
  heading_wraps_past_north();
  focus_needs_a_steady_look();
  sweeping_past_does_not_focus();
  zoom_steps_in_and_out();
  zoom_skips_what_a_place_lacks();
  a_tap_focuses_without_waiting();
  an_opened_card_survives_a_wandering_head();
  reach_brings_the_horizon_forward();
  looking_up_picks_the_label_above();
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
