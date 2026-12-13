# EventHub – four-minute demonstration

Record one narrated video in your own voice. Aim to finish at 3:55. Use synthetic accounts and attendees. Prepare the organiser profile, a customer profile and a guest observer tab at `http://localhost:18080`. Pre-fill the event wizard with a title, description, venue, future date and three numbered General seats. Keep it at Preview. Have a second confirmed sample ticket ready for check-in.

| Time | Screen and action |
| --- | --- |
| 0:00–0:22 | Open the homepage. Use **Explore events**, apply a filter and show the public **Add Event** action. |
| 0:22–0:48 | Show **Organiser sign in**, then switch to the prepared organiser’s event preview. Show seating mode and tier quantities and click **Publish event**. |
| 0:48–1:12 | Open the new event in a guest window. Show the three available seats. Switch to the customer profile, show signup or sign-in and open the same event. |
| 1:12–1:58 | Place the observer and customer side by side. Select A1, review and confirm. Show the QR, the observer count changing to two and the organiser **Bookings** row. |
| 1:58–2:33 | Show A1 disabled, then cancel from **My tickets**. Show the count returning to three. Use a second reference in organiser **Check-in** and submit it twice. |
| 2:33–3:03 | Show Docker Desktop or `docker compose ps`, MongoDB primary status and `/api/health`. |
| 3:03–3:37 | Show local passing test output and the GitHub Actions workflow YAML. Show a hosted run only if it matches the approved repository and demonstrated revision. |
| 3:37–3:55 | Return to EventHub. Summarise verified scope and close. |

## Narration

**0:00–0:22.** “I'm Sikandar Javed, and this is EventHub, my Full-Stack Development semester project. Customers can browse events, filter by city, date, category or budget, and save events for later. The Add Event button is visible before sign-in so organisers know how to start.”

**0:22–0:48.** “The organiser workspace is protected by a server-side role. New accounts start as customers, and an administrator can activate organiser access. This wizard collects event details, the venue, schedule and ticket inventory. I’ve allocated three numbered General seats. I’ll publish the event so it becomes available to customers.”

**0:48–1:12.** “This is the same event in an independent guest browser. It shows three available seats. I'm switching to a signed-in customer in a separate browser profile. The customer sees the published listing and can continue to checkout.”

**1:12–1:58.** “I'm selecting A1 and confirming a simulated booking. EventHub collects attendee information and displays an order total, without collecting payment details. The ticket shows the reference, seat and QR code. The observer has dropped to two available seats without refreshing, and the organiser has a new booking row. Both views received a real WebSocket notification after MongoDB committed the reservation.”

**1:58–2:33.** “A1 is disabled on the seat map. A concurrent request is also checked by the server. I'll cancel this booking from My Tickets. Notice the observer count go back to three. This second reference belongs to a confirmed booking. The first check-in succeeds, and repeating it is rejected.”

**2:33–3:03.** “The Docker stack has three running services. Nginx serves the React build, Express handles the API and WebSocket connections, and MongoDB runs as a replica set. This health endpoint shows the database is ready. A transaction keeps the booking and stock changes together.”

**3:03–3:37.** “The frontend unit suite passed three tests and the backend runner reported thirteen passes. The backend cases covered sign-in, role restrictions, competing seat requests, cancellation, check-in and live subscriptions. This GitHub Actions configuration runs the checks on pushes and pull requests to main. The workflow passed local validation.” Add a sentence on the hosted result only when you can show it.

**3:37–3:55.** “EventHub demonstrates a verified local flow from publishing an event to booking and checking in. The checks used one Docker host and separate browser sessions. The tickets and payments are simulated. Thank you.”

## Recording and upload checklist

- Practise both reservation and cancellation. Keep the views side by side or arrange fast window switching.
- Record at a readable scale. Hide environment files, credentials, terminal history, tokens and real attendee data.
- Verify audio and keep the final recording at or below 4:00.
- Upload one video as **Unlisted**, test access while signed out and retain access for at least two months.
- Add the verified URL to the report. Omit a hosted CI result, separate-machine deployment or usability feedback until there is genuine evidence.
