# Camera attendance

A face-recognition device at the school tells PTS who it saw. PTS shows that to the class teacher, who confirms the attendance.

**PTS does not recognise faces.** This module is the PTS side only. The demo uses simulated sightings, and the accuracy of a real system depends on the device and where the cameras are placed.

## Rules the server enforces
- Nothing is saved as attendance until the class teacher or an administrator confirms it.
- A student who was not seen is never marked absent automatically.
- Only students with recorded parental consent can be matched. Everyone else is marked by hand.
- PTS accepts only an admission number, a time and a match level. An event with any other field, such as an image, is refused.
- Withdrawing consent deletes the student's sightings and removes them from the device's list. Confirmed attendance stays.
- Sightings older than 30 days are deleted the next time a device sends data or a teacher opens the review.

## Demo steps
1. Log in as `admin` and open **Camera Attendance**. Choose class 10-A and click **Simulate camera**.
2. Log in as `teacher` and open **Camera Attendance**. The four students show the four cases: seen, unsure, not seen and no consent.
3. Mark the remaining students and click **Confirm attendance**.
4. Open **Parent consent** to show how consent is recorded and withdrawn.

Tell the audience that the sightings are simulated. The screen says so too, and confirmed records are saved as "Simulated camera". Simulation writes real attendance records once confirmed, so use it only in a demo school. It switches off when a real device is added.

## Device API
An administrator adds the device under **Camera Attendance → Devices**. The key is shown once. Send it as the `X-Device-Key` header, over HTTPS only.

`GET /api/camera/device/roster` returns `{ "admission_nos": ["2026001"] }`: the students the device may recognise. The device must erase the face data of anyone who is no longer on the list.

`POST /api/camera/device/events` takes up to 200 events:
```json
{ "events": [{ "event_id": "gate1-000123", "admission_no": "2026001", "seen_at": "2026-07-01T07:52:10+05:30", "confidence": 0.97 }] }
```
- `event_id` must be unique for the device. Sending it again is safe and returns `duplicate`.
- `seen_at` needs a time zone, and can't be in the future or more than 7 days old.
- `confidence` is from 0 to 1. The level needed to suggest "present" is set on the Devices tab (90% by default).
- The reply gives a result for each event. An empty list works as a heartbeat.

## Before a live pilot
- Get legal advice on children's biometric data, and agree the consent form with the school.
- Choose and test the recognition device, and write the connector from it to this API.
- Host PTS on a normal server. On Netlify the whole database is saved after every change, so a morning rush of events could be slow or lose data.
- Measure the device against manual attendance before relying on it.
