# My Barber — Starter Project

यह शुरुआती प्रोजेक्ट है, पूरा production-ready सिस्टम नहीं।

## फ़ाइलें
- `public/index.html` — ग्राहक बुकिंग पेज का HTML
- `public/styles.css` — वेबसाइट की डिजाइन
- `public/firebase-config.js` — Firebase web configuration
- `public/app.js` — बुकिंग पेज का JavaScript
- `firestore.rules` — Firestore security rules का शुरुआती सेट
- `firebase.json` — Firebase deployment configuration
- `functions/package.json` — Cloud Functions dependencies
- `functions/tsconfig.json` — TypeScript configuration
- `functions/src/index.ts` — booking Cloud Function
- `.github/workflows/pages.yml` — GitHub Pages deployment workflow
- `.gitignore` — अनावश्यक फाइलों को Git से बाहर रखता है

## GitHub पर डालना
सभी फाइलों/फोल्डरों को उसी नाम और संरचना में repository में अपलोड करें। केवल ZIP अपलोड न करें; ZIP को extract करके उसके अंदर की फाइलें अपलोड करें।

## जरूरी सेटअप
1. Firebase Console में Authentication और Firestore चालू करें।
2. `public/firebase-config.js` में अपने Firebase Web config की values रखें।
3. Cloud Functions deploy करने के लिए Firebase CLI और billing-enabled Firebase project की जरूरत पड़ सकती है।
4. GitHub repository में Settings → Pages → Build and deployment → Source में GitHub Actions चुनें।

## ध्यान दें
यह starter है। इसमें अभी barber/admin dashboard, customer booking lookup/cancellation, वास्तविक live slot availability, notifications, subscription/payment और production-grade security पूरी तरह शामिल नहीं हैं। इसे live business में चलाने से पहले परीक्षण और सुरक्षा सुधार जरूरी हैं।
