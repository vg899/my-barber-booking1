import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, getDoc, collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const functions = getFunctions(app, "asia-south1");
const params = new URLSearchParams(location.search);
const shopId = params.get("shop");
const form = document.querySelector("#booking-form");
const message = document.querySelector("#message");
const serviceSelect = document.querySelector("#service");
const timeSelect = document.querySelector("#booking-time");
const dateInput = document.querySelector("#booking-date");
const submitButton = document.querySelector("#submit-button");

const today = new Date();
dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
for (let hour = 8; hour <= 21; hour++) {
  for (const minute of [0, 30]) {
    if (hour === 21 && minute === 30) continue;
    const value = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    timeSelect.append(option);
  }
}

async function loadShop() {
  if (!shopId) {
    message.textContent = "बुकिंग लिंक में shop ID नहीं मिली है।";
    submitButton.disabled = true;
    return;
  }
  try {
    const shopSnap = await getDoc(doc(db, "shops", shopId));
    if (!shopSnap.exists()) throw new Error("यह दुकान उपलब्ध नहीं है।");
    const shop = shopSnap.data();
    document.querySelector("#shop-name").textContent = shop.name || "My Barber";
    document.querySelector("#shop-address").textContent = shop.address || "";
    const servicesSnap = await getDocs(collection(db, "shops", shopId, "services"));
    servicesSnap.forEach((serviceDoc) => {
      const service = serviceDoc.data();
      if (service.active === false) return;
      const option = document.createElement("option");
      option.value = serviceDoc.id;
      option.textContent = `${service.name || "Service"} — ₹${service.price ?? ""}`;
      serviceSelect.append(option);
    });
  } catch (error) {
    message.textContent = error.message || "दुकान की जानकारी लोड नहीं हो सकी।";
    submitButton.disabled = true;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";
  if (!shopId) return;
  submitButton.disabled = true;
  try {
    const createBooking = httpsCallable(functions, "createBooking");
    const result = await createBooking({
      shopId,
      serviceId: serviceSelect.value,
      date: dateInput.value,
      time: timeSelect.value,
      customerName: document.querySelector("#customer-name").value.trim(),
      customerPhone: document.querySelector("#customer-phone").value.trim()
    });
    message.textContent = `बुकिंग सफल! आपका Booking ID: ${result.data.bookingId}`;
    form.reset();
    dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  } catch (error) {
    message.textContent = error.message || "बुकिंग नहीं हो सकी। कृपया दोबारा कोशिश करें।";
  } finally {
    submitButton.disabled = false;
  }
});

loadShop();
