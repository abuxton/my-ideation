# Data sources

Checked on 30 December 2026. Read the terms again before building on them.

## What each source gives you

| Need | OpenStreetMap | Google Places |
|---|---|---|
| Name, location and type | Yes | Yes |
| Opening times | [`opening_hours`](https://wiki.openstreetmap.org/wiki/Tag:amenity=restaurant), where someone has added it | [Yes](https://developers.google.com/maps/documentation/places/web-service/data-fields?authuser=3), on the Enterprise price tier |
| Menu | `website:menu` link, where someone has added it | No menu field. Website link only |
| Photos and ratings | No | Yes |
| Adverts | No | No |
| Saving a copy | Yes, with credit under its [licence](https://www.openstreetmap.org/copyright) | [Mostly not allowed](https://developers.google.com/maps/documentation/places/web-service/policies?authuser=6), except place IDs |

**Start with OpenStreetMap.** It fits an open project, it can be saved for
offline use, and it needs no key. Add Google Places later for better coverage.

If Google data is added:

- Show the Google logo or the words "Google Maps", and credit photos and reviews.
- Don't put it on a map that isn't Google's. Google's terms don't say how that
  applies to labels over a camera view, so ask before publishing anything.
- Keep the key on the phone or a server. This repo is public.

## Adverts

Google [shows adverts in Maps](https://support.google.com/maps/answer/9947218?hl=en),
but I found no public way for another app to read them. Options:

1. Businesses publish their own offers in a simple open format, with a location
   and an end date.
2. Read offers from a business's own website, where its terms allow it.
3. Make up adverts for the demo.

Use option 3 for the prototype and option 1 if it becomes real.

## The real street

What the simulator uses for East Grinstead High Street, gathered on 31 December
2026:

| Part | Source |
|---|---|
| Building outlines, roads, shops and most opening times | OpenStreetMap |
| Nearby stations, parks and hotels | OpenStreetMap |
| Walls: timber, brick, stone or painted | Judged by eye from Google Street View, dated March 2024. No images are copied |
| Newer opening times, menus and offers | Each business's own website, CAMRA, Just Eat or find-open.co.uk. The `checked` field in the data says which |
| Heights | OpenStreetMap where it lists storeys, otherwise a guess |

Things to know:

- **Source icons** are worked out from the `checked` and `ads` fields. Opening
  times stay with the place whichever source is on, because the data doesn't
  record which one gave them.
- **What is hidden** is worked out from the outlines and heights above, so a
  wrong height can put a place on the wrong side of the horizon.
- **Adverts.** Google Maps showed one for "restaurants" (Gravetye Manor, 5 km
  away) and two for "hotels" (Premier Inn and Travelodge). None was for a
  business on the High Street. They depend on the search, so another person or
  day may see others.
- **Offers** came from four businesses' own websites: Monsoon Dining Rooms, Tree
  Frog, Nest and The Dorset Arms. Those with an end date stop showing after it.
- **Menus** with prices were readable for only two places, The Crown and Surma.
- **The map can be wrong.** OpenStreetMap has The Dorset Arms closing at 13:00 on
  weekdays, where CAMRA has 23:00.

## Putting labels in the right place

Phones are typically accurate to
[about 4.9 m under open sky](https://www.gps.gov/node/70), and worse near
buildings. This is how far a 5 m sideways error moves a label:

| Distance to the place | Label is out by |
|---|---|
| 10 m | 27 degrees |
| 20 m | 14 degrees |
| 50 m | 6 degrees |
| 100 m | 3 degrees |
| 200 m | 1 degree |

Compass error comes on top. So:

- **Far places:** GPS and a compass should be good enough.
- **Near places:** match the camera view to known street images. Google's
  [Geospatial API](https://developers.google.com/ar/develop/geospatial) does this
  where Street View exists, on phones and on Android XR.
- **An open alternative:** [OpenFLAME](https://arxiv.org/abs/2510.03915v1) is
  research into shared visual positioning. The paper reports indoor results only,
  and says the code will be released after publication.

Until near labels are reliable, show them as a list for the direction you are
facing instead of pinning them to doors.
