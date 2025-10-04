// functions/src/index.ts
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { setGlobalOptions } from "firebase-functions/v2";
import * as admin from "firebase-admin";
import * as logger from "firebase-functions/logger";

setGlobalOptions({ region: "us-central1", maxInstances: 10 });

if (admin.apps.length === 0) admin.initializeApp();
const db = admin.firestore();

async function findByBadgeNumber(input: string) {
  const raw = (input ?? "").trim();
  if (!raw) return null;

  // Try string match on 'badgeNumber'
  let snap = await db.collection("customers").where("badgeNumber", "==", raw).limit(1).get();
  if (!snap.empty) return snap.docs[0];

  // Try numeric match if stored as number
  const asNum = Number(raw);
  if (!Number.isNaN(asNum)) {
    snap = await db.collection("customers").where("badgeNumber", "==", asNum).limit(1).get();
    if (!snap.empty) return snap.docs[0];
  }
  return null;
}

async function findByEmail(input: string) {
  const e = (input ?? "").trim().toLowerCase();
  if (!e) return null;
  const snap = await db.collection("customers").where("email", "==", e).limit(1).get();
  return snap.empty ? null : snap.docs[0];
}

export const ensureMemberAuth = onCall(async (request) => {
  const data = (request.data || {}) as { badge?: string; email?: string };
  const badge = (data.badge ?? "").toString();
  const emailInput = (data.email ?? "").toString().toLowerCase();

  if (!badge && !emailInput) {
    throw new HttpsError("invalid-argument", "Provide badge or email.");
  }

  // Lookup customer
  const doc = badge ? await findByBadgeNumber(badge) : await findByEmail(emailInput);
  if (!doc) {
    logger.warn("ensureMemberAuth:not-found", { badge, emailInput });
    throw new HttpsError("not-found", "No matching member.");
  }

  const c = doc.data() || {};
  const email = String(c.email || "").toLowerCase();
  const badgeNumber = c.badgeNumber != null ? String(c.badgeNumber) : "";
  const name = c.fullName || "Member";

  if (!email) {
    logger.warn("ensureMemberAuth:no-email", { customerId: doc.id });
    throw new HttpsError("failed-precondition", "Member has no email on file.");
  }

  // Ensure Auth user exists
  let user: admin.auth.UserRecord;
  let created = false;
  try {
    user = await admin.auth().getUserByEmail(email);
  } catch (e: any) {
    if (e?.code === "auth/user-not-found") {
      user = await admin.auth().createUser({
        email,
        password: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2),
        displayName: name,
        disabled: false,
      });
      created = true;
    } else {
      logger.error("ensureMemberAuth:auth-lookup-failed", { email, error: e?.message || e });
      throw new HttpsError("internal", e?.message || "Auth lookup failed");
    }
  }

  // Optional custom claims
  const claims = { role: "member", badge: badgeNumber, customerId: doc.id };
  const current = (user.customClaims as any) || {};
  const needsUpdate =
    current.role !== claims.role ||
    current.badge !== claims.badge ||
    current.customerId !== claims.customerId;

  if (needsUpdate) {
    await admin.auth().setCustomUserClaims(user.uid, claims);
  }

  // 👉 Log and return created flag so you can verify in logs
  logger.info("ensureMemberAuth", { email, badgeNumber, customerId: doc.id, created });
  return { email, uid: user.uid, created };
});
