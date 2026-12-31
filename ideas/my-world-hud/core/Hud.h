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

// How much of a place is drawn. Distance and the range shown decide it.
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
  float height;            // metres to the top of what you would see. 0 is never in sight
  float radius;            // metres. Walls this close to it are its own
  uint8_t sources;         // one bit for each source it came from
};

// One straight piece of a building's outline, for working out what is hidden.
struct Wall {
  float east1, north1, east2, north2;
  float height;
};

struct Pose {
  float east, north;       // metres
  float heading, pitch;    // degrees. 0 is north, clockwise. Pitch is up
};

// Where the picture is drawn from. The wearer's eye, or above when zoomed out.
struct Camera {
  float east, north, up;   // metres
  float heading, pitch;    // degrees. A pitch of -90 looks straight down
};

struct Screen {
  float width, height;     // pixels
  float fov;               // horizontal field of view, degrees
  float line;              // height of one line of text, pixels
};

struct Settings {
  float smallest = 0.7f;        // size of the furthest place shown. The nearest is 1
  float fullSize = 0.85f;       // places at least this big get a full label
  float focusAngle = 4.0f;      // degrees from the centre that count as looking at it
  float switchMargin = 1.0f;    // degrees a new place must win by to take focus
  float letGoAngle = 25.0f;     // degrees you can look away from an opened card
  float dwell = 0.5f;           // seconds held in the centre before it focuses
  uint8_t maxLabels = 7;
  uint8_t maxLabelsAbove = 14;  // zoomed out, when nobody is walking by it
  float raisedUp = 45.0f, raisedBack = 60.0f, raisedPitch = -28.0f;
  float aboveUp = 380.0f, aboveAhead = 110.0f;  // for a range of 500 m, more for further
};

struct Label {
  int16_t place;
  Detail detail;
  float x, y, w, h;        // top-left and size, pixels
  float anchorX, anchorY;  // where the place itself is, on the horizon
  float glow;              // 0 hidden to 1 bright
  float size;              // 1 nearest, smaller with distance. Scales text and dots
  float distance;          // metres
  bool open;
  bool inSight;            // false when buildings hide it
};

struct Card {
  float x, y, w, h;
  float anchorX, anchorY;
  float distance;
  bool open, inSight;
};

bool isOpen(const Place& p, int minute);

class Hud {
 public:
  static const int kMaxPlaces = 96;
  static const int kMaxWalls = 768;

  explicit Hud(const Settings& s = Settings()) : s_(s) {}

  void setScreen(const Screen& screen) { screen_ = screen; }
  void clearPlaces();
  bool addPlace(const Place& p);           // false when full
  void clearWalls() { wallCount_ = 0; sightKnown_ = false; }
  bool addWall(const Wall& w);             // false when full

  // What the wearer does.
  void setRange(float nearest, float farthest);  // metres. Places outside are not shown
  void lookFor(Kind kind) { wanted_ = kind; }
  void useSources(uint8_t sources) { sources_ = sources; }  // hides places from no other source
  void zoomIn();
  void back();
  void setHidden(bool hidden);
  void setLift(float lift);                // 0 street, 0.5 raised, 1 straight above
  void pick(int place);                    // focus a place without facing it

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
  const Camera& camera() const { return camera_; }
  float lift() const { return lift_; }

 private:
  struct Tracked {
    float distance, angle;                 // degrees left or right of the wearer
    float aim;                             // degrees from the centre of the view
    float anchorX, anchorY;
    float x, w, h;
    float offset, targetOffset;            // top of the label, from the horizon
    float glow, size;
    Detail detail;
    bool inView, exposed, wanted, placed, inSight;
  };

  float depthInRange(float distance) const;  // 0 at the near end, 1 at the far end
  bool raised() const { return lift_ > 0.02f; }
  void moveCamera(float seconds, const Pose& pose);
  void updateSight(const Pose& pose);
  bool canSee(const Pose& pose, const Place& p) const;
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
  Wall walls_[kMaxWalls];
  Label labels_[kMaxPlaces];
  Card card_ = {};
  Camera camera_ = {};
  float sightEast_ = 0, sightNorth_ = 0;
  bool sightKnown_ = false, picked_ = false;
  float lift_ = 0, liftTarget_ = 0;
  int wallCount_ = 0;
  int count_ = 0, labelCount_ = 0, more_ = 0;
  int focus_ = -1, candidate_ = -1, dismissed_ = -1;
  Page page_ = Summary;
  Kind wanted_ = AnyKind;
  uint8_t sources_ = 255;
  float nearest_ = 0, farthest_ = 500, dwellTime_ = 0;
  bool hidden_ = false;
};

}  // namespace hud
