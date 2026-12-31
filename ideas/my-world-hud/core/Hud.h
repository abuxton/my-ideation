// The layer that turns "where am I looking?" into "what should I see?".
//
// Plain C++11: no hardware, no heap, no drawing. A device calls update() with
// where the wearer is and which way they face, then draws labels() and card().
// The browser simulator and, later, the ESP32 and glasses share this file.
#pragma once
#include <stdint.h>

namespace hud {

enum Kind : uint8_t { Food, Coffee, Shop, Culture, Park, Transit, Everyday,
                      Adverts = 254, AnyKind = 255 };  // the last two only for lookFor()

// How much of a place is drawn. Distance and reach decide it.
enum Detail : uint8_t { Dot, Name, Full };

// How far the wearer has zoomed in on the focused place.
enum Page : uint8_t { Summary, Times, Menu, Route };

struct Span {
  int16_t opens, closes;   // minutes after midnight. closes < opens runs past midnight
};

struct Place {
  float east, north;       // metres from a fixed point
  Kind kind;
  bool hasHours, hasMenu;
  uint8_t spanCount;       // times it opens today. 0 with hasHours is closed all day
  Span spans[2];
  bool advert;             // drawn as an advert. Never moves it up the ranking
  float nameWidth;         // pixels, measured by the drawing driver
};

struct Pose {
  float east, north;       // metres
  float heading, pitch;    // degrees. 0 is north, clockwise. Pitch is up
};

struct Screen {
  float width, height;     // pixels
  float fov;               // horizontal field of view, degrees
  float line;              // height of one line of text, pixels
};

struct Settings {
  float nearLimit = 100.0f;     // metres. Closer than this: Full
  float middleLimit = 500.0f;   // metres. Closer than this: Name. Beyond: Dot
  float maxReach = 20.0f;       // full reach multiplies both limits by this
  float focusAngle = 4.0f;      // degrees from the centre that count as looking at it
  float switchMargin = 1.0f;    // degrees a new place must win by to take focus
  float letGoAngle = 25.0f;     // degrees you can look away from an opened card
  float dwell = 0.5f;           // seconds held in the centre before it focuses
  uint8_t maxLabels = 7;
};

struct Label {
  int16_t place;
  Detail detail;
  float x, y, w, h;        // top-left and size, pixels
  float anchorX, anchorY;  // where the place itself is, on the horizon
  float glow;              // 0 hidden to 1 bright
  float distance;          // metres
  bool open;
};

struct Card {
  float x, y, w, h;
  float anchorX, anchorY;
  float distance;
  bool open;
};

bool isOpen(const Place& p, int minute);

class Hud {
 public:
  static const int kMaxPlaces = 96;

  explicit Hud(const Settings& s = Settings()) : s_(s) {}

  void setScreen(const Screen& screen) { screen_ = screen; }
  void clearPlaces();
  bool addPlace(const Place& p);           // false when full

  // What the wearer does.
  void setReach(float reach);              // 0 is the street, 1 is the horizon
  void lookFor(Kind kind) { wanted_ = kind; }
  void zoomIn();
  void back();
  void setHidden(bool hidden);

  void update(float seconds, const Pose& pose, int minute);

  // What to draw.
  const Label* labels() const { return labels_; }
  int labelCount() const { return labelCount_; }
  int moreCount() const { return more_; }  // places in view left out for space
  int focus() const { return focus_; }     // place index, or -1
  Page page() const { return page_; }
  const Card& card() const { return card_; }
  int candidate() const { return candidate_; }
  float dwellProgress() const;             // 0 to 1 while a place is gaining focus
  float reach() const { return reach_; }
  float nearLimit() const { return s_.nearLimit * reachScale(); }
  float middleLimit() const { return s_.middleLimit * reachScale(); }

 private:
  struct Tracked {
    float distance, angle;                 // angle from the view centre, degrees
    float anchorX, anchorY;
    float x, w, h;
    float offset, targetOffset;            // top of the label, from the horizon
    float glow;
    Detail detail;
    bool inView, reachable, placed;
  };

  float reachScale() const;
  float passedLimit() const;               // closer than this has been reached past
  void project(const Pose& pose);
  void arrange(float seconds);
  void updateFocus(float seconds);
  void publish(float seconds, int minute);
  float aimError(const Tracked& t) const;
  void placeCard(int minute);
  void focusOn(int place);
  void unfocus();

  Settings s_;
  Screen screen_ = {320, 240, 60, 16};
  Place places_[kMaxPlaces];
  Tracked tracked_[kMaxPlaces];
  Label labels_[kMaxPlaces];
  Card card_ = {};
  int count_ = 0, labelCount_ = 0, more_ = 0;
  int focus_ = -1, candidate_ = -1, dismissed_ = -1;
  Page page_ = Summary;
  Kind wanted_ = AnyKind;
  float reach_ = 0, dwellTime_ = 0;
  bool hidden_ = false;
};

}  // namespace hud
