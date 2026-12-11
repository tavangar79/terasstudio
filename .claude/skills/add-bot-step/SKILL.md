---
name: add-bot-step
description: How to add, remove or change a step in the Instagram bot conversation (e.g. ask phone number, change the follow check, add a confirmation) in this project. Use whenever the reservation flow in api/src/bot/flow.js must change.
---

# Add or change a bot step

The conversation is a small state machine. The current step is `reservation.status`.

## Checklist (example: ask for a phone number after the name)

1. **Status:** add `WAIT_PHONE: 'WAIT_PHONE'` to `STATUS` in `api/src/models/Reservation.js`. Add a field if the step stores data (`phone: String`).
2. **Texts:** add Persian texts to `DEFAULT_TEXTS` in `api/src/bot/texts.js`:
   ```js
   askPhone: 'لطفاً شماره موبایل خود را بفرستید:',
   badPhone: 'شماره موبایل معتبر نیست. مثال: 09121234567',
   ```
   Add the same keys with a help label to `TEXT_HELP` in `web/src/pages/Settings.jsx`.
3. **Flow:** in `api/src/bot/flow.js`:
   - add the status to `IN_PROGRESS`
   - point the previous step at the new one (in `onName`: `reservation.status = STATUS.WAIT_PHONE` and send `askPhone`)
   - add a handler and a `case`:
   ```js
   case STATUS.WAIT_PHONE:
     return onPhone(reservation, event);

   async function onPhone(reservation, event) {
     const phone = event.kind === 'text' ? toEnglishDigits(event.text).trim() : '';
     if (!/^09\d{9}$/.test(phone)) return boxapi.sendText(reservation.igUserId, await text('badPhone'));
     reservation.phone = phone;
     reservation.status = STATUS.WAIT_COUNT;
     await reservation.save();
     await boxapi.sendText(reservation.igUserId, await text('askCount', { name: reservation.name }));
   }
   ```
4. **Panel:** add the status label and color to `STATUS` in `web/src/utils.js`. Show the new field in `ReservationDetail.jsx` (and in `Receipts.jsx` if the admin needs it).
5. **Capacity:** if the new step comes *after* seats are held, check `HOLDING_STATUSES` in `Reservation.js`.
6. **Stuck customers:** if the step waits on something external (like the follow check), add a timeout in `api/src/jobs/expireHolds.js`.
7. **Try it by hand** with the `simulate-webhook` skill, walking the whole flow including wrong answers.
8. Commit and push.

Keep each handler short: validate → save → send the next question.
