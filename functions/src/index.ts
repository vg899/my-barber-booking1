import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { randomUUID } from "crypto";

initializeApp();
const db = getFirestore();

type BookingInput = {
  shopId: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  customerName: string;
  customerPhone: string;
};

export const createBooking = onCall(
  { region: "asia-south1", enforceAppCheck: false },
  async (request) => {
    const data = request.data as BookingInput;
    if (!data?.shopId || !data?.serviceId || !data?.date || !data?.time ||
        !data?.customerName?.trim() || !data?.customerPhone?.trim()) {
      throw new HttpsError("invalid-argument", "कृपया सभी जानकारी भरें।");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !/^\d{2}:\d{2}$/.test(data.time)) {
      throw new HttpsError("invalid-argument", "तारीख या समय सही नहीं है।");
    }

    const shopRef = db.doc(`shops/${data.shopId}`);
    const serviceRef = db.doc(`shops/${data.shopId}/services/${data.serviceId}`);
    const [shopSnap, serviceSnap] = await Promise.all([shopRef.get(), serviceRef.get()]);
    if (!shopSnap.exists || !serviceSnap.exists) {
      throw new HttpsError("not-found", "दुकान या सेवा नहीं मिली।");
    }
    const shop = shopSnap.data()!;
    const service = serviceSnap.data()!;
    if (shop.active === false || service.active === false) {
      throw new HttpsError("failed-precondition", "यह दुकान या सेवा अभी उपलब्ध नहीं है।");
    }

    const staffSnap = await db.collection(`shops/${data.shopId}/staff`)
      .where("active", "==", true).get();
    const staff = staffSnap.docs.filter((s) => {
      const d = s.data();
      return !Array.isArray(d.skills) || d.skills.includes(data.serviceId);
    });
    if (staff.length === 0) {
      throw new HttpsError("failed-precondition", "इस सेवा के लिए स्टाफ उपलब्ध नहीं है।");
    }

    const bookingId = randomUUID().slice(0, 12).toUpperCase();
    const bookingRef = db.doc(`shops/${data.shopId}/bookings/${bookingId}`);
    const startMinutes = Number(data.time.slice(0, 2)) * 60 + Number(data.time.slice(3, 5));
    const duration = Math.max(15, Number(service.durationMinutes || 30));
    const endMinutes = startMinutes + duration;

    await db.runTransaction(async (tx) => {
      // Read all candidate bookings first, then write once a free staff member is found.
      let chosenStaff: FirebaseFirestore.DocumentReference | null = null;
      for (const staffDoc of staff) {
        const staffRef = staffDoc.ref;
        const existing = await tx.get(
          db.collection(`shops/${data.shopId}/bookings`)
            .where("staffId", "==", staffDoc.id)
            .where("date", "==", data.date)
            .where("status", "in", ["confirmed", "pending"])
        );
        const conflict = existing.docs.some((b) => {
          const booking = b.data();
          const bStart = Number(booking.startMinutes);
          const bEnd = Number(booking.endMinutes);
          return startMinutes < bEnd && endMinutes > bStart;
        });
        if (!conflict) { chosenStaff = staffRef; break; }
      }
      if (!chosenStaff) throw new HttpsError("resource-exhausted", "इस समय कोई स्टाफ खाली नहीं है।");

      tx.set(bookingRef, {
        bookingId, shopId: data.shopId, serviceId: data.serviceId,
        serviceName: service.name || "", price: Number(service.price || 0),
        date: data.date, time: data.time, startMinutes, endMinutes,
        customerName: data.customerName.trim(),
        customerPhone: data.customerPhone.trim(),
        staffId: chosenStaff.id, status: "confirmed",
        createdAt: FieldValue.serverTimestamp()
      });
    });

    return { bookingId };
  }
);
