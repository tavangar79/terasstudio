import mongoose from 'mongoose';

// Every step of the conversation is a status of the reservation:
export const STATUS = {
  WAIT_NAME: 'WAIT_NAME', // we asked the name
  WAIT_COUNT: 'WAIT_COUNT', // we asked how many people
  WAIT_RECEIPT: 'WAIT_RECEIPT', // we sent price + card number, waiting for receipt image
  PENDING_APPROVAL: 'PENDING_APPROVAL', // receipt received, admin must check it
  APPROVED: 'APPROVED', // admin approved, QR code sent
  CANCELLED: 'CANCELLED', // admin rejected the receipt (or customer restarted)
  EXPIRED: 'EXPIRED', // customer didn't send the receipt in time
};

// These statuses "hold" seats, so they count against the night's capacity
export const HOLDING_STATUSES = [STATUS.WAIT_RECEIPT, STATUS.PENDING_APPROVAL, STATUS.APPROVED];

const checkinSchema = new mongoose.Schema({
  count: Number, // how many people entered at this time
  at: { type: Date, default: Date.now },
  by: String, // staff username
});

const reservationSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true }, // human-friendly code: YL-1001
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    igUserId: String, // copy of customer.igUserId (easier to search)
    username: String, // copy of customer.username
    night: { type: mongoose.Schema.Types.ObjectId, ref: 'Night', required: true },
    status: { type: String, enum: Object.values(STATUS), default: STATUS.WAIT_NAME },

    name: String, // step 4
    peopleCount: Number, // step 5
    description: { type: String, default: '' }, // admin's own note (never sent to the customer), searchable
    pricePerPerson: Number, // copied from the night when the count is set
    totalPrice: Number,

    receiptFile: String, // step 6: file name of the receipt image inside the uploads folder (e.g. YL-1001-1734000000000.jpg)
    receiptUrl: String, // original Instagram URL (expires after some days, that's why we also save the file)
    receiptAt: Date,
    holdUntil: Date, // WAIT_RECEIPT expires after this time

    approvedBy: String,
    approvedAt: Date,
    rejectReason: String,
    rejectedBy: String,

    movedFrom: String, // title of the previous night, if an admin moved this reservation
    movedBy: String,
    movedAt: Date,

    qrToken: { type: String, unique: true, sparse: true }, // secret random string inside the QR link
    arrivedCount: { type: Number, default: 0 },
    checkins: [checkinSchema],
  },
  { timestamps: true },
);

export const Reservation = mongoose.model('Reservation', reservationSchema);
