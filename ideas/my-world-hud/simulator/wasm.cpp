// Lets the browser page call the C++ in ../core. Built by: make wasm
#include "../core/Hud.h"

#define EXPORT(name) extern "C" __attribute__((export_name(#name)))

static hud::Hud h;
static float out[hud::Hud::kMaxPlaces * 12];

EXPORT(clear) void clear() { h.clearPlaces(); }
EXPORT(add) int add(float east, float north, int kind, int hasHours, int hasMenu, int spans,
                    int opens1, int closes1, int opens2, int closes2, int advert, float nameWidth) {
  return h.addPlace({east, north, (hud::Kind)kind, hasHours != 0, hasMenu != 0, (uint8_t)spans,
                     {{(int16_t)opens1, (int16_t)closes1}, {(int16_t)opens2, (int16_t)closes2}},
                     advert != 0, nameWidth});
}
EXPORT(screen) void screen(float w, float hgt, float fov, float line) { h.setScreen({w, hgt, fov, line}); }
EXPORT(reach) void reach(float r) { h.setReach(r); }
EXPORT(lookFor) void lookFor(int kind) { h.lookFor((hud::Kind)kind); }
EXPORT(zoomIn) void zoomIn() { h.zoomIn(); }
EXPORT(back) void back() { h.back(); }
EXPORT(hide) void hide(int on) { h.setHidden(on != 0); }
EXPORT(update) void update(float seconds, float east, float north, float heading, float pitch, int minute) {
  h.update(seconds, {east, north, heading, pitch}, minute);
}

EXPORT(focus) int focus() { return h.focus(); }
EXPORT(page) int page() { return h.page(); }
EXPORT(candidate) int candidate() { return h.candidate(); }
EXPORT(dwell) float dwell() { return h.dwellProgress(); }
EXPORT(more) int more() { return h.moreCount(); }
EXPORT(nearLimit) float nearLimit() { return h.nearLimit(); }
EXPORT(middleLimit) float middleLimit() { return h.middleLimit(); }

EXPORT(out) const float* outPtr() { return out; }
// 11 numbers per label, in the order of hud::Label. Returns how many labels.
EXPORT(labels) int labels() {
  float* o = out;
  for (int i = 0; i < h.labelCount(); ++i) {
    const hud::Label& l = h.labels()[i];
    const float v[] = {(float)l.place, (float)l.detail, l.x, l.y, l.w, l.h, l.anchorX, l.anchorY,
                       l.glow, l.distance, l.open ? 1.0f : 0.0f};
    for (float f : v) *o++ = f;
  }
  return h.labelCount();
}
// 8 numbers, in the order of hud::Card.
EXPORT(card) void card() {
  const hud::Card& c = h.card();
  const float v[] = {c.x, c.y, c.w, c.h, c.anchorX, c.anchorY, c.distance, c.open ? 1.0f : 0.0f};
  for (int i = 0; i < 8; ++i) out[i] = v[i];
}
