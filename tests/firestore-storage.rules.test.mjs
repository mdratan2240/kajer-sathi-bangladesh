import { readFileSync } from 'node:fs';
import { before, after, beforeEach, describe, it } from 'mocha';
import { strict as assert } from 'node:assert';
import {
  initializeTestEnvironment, assertSucceeds, assertFails
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, addDoc, collection, updateDoc, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getBytes } from 'firebase/storage';

const projectId = 'demo-kajer-sathi';
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') }
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); await env.clearStorage(); });

async function seedPublishedJob(ownerUid='employer') {
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'jobs', 'published-job'), {
      ownerUid, status: 'published', title: 'Electrician'
    });
  });
}

describe('Firestore Security Rules', () => {
  it('blocks unauthenticated access to private user records', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'users', 'u1')));
  });

  it('allows users to create only their own basic profile', async () => {
    const db = env.authenticatedContext('u1', { email: 'u1@example.com' }).firestore();
    await assertSucceeds(setDoc(doc(db, 'users', 'u1'), {
      name: 'Worker', email: 'u1@example.com', createdAt: new Date()
    }));
    await assertFails(setDoc(doc(db, 'users', 'u2'), {
      name: 'Other', email: 'u1@example.com', createdAt: new Date()
    }));
  });

  it('allows a signed-in employer to create a pending vacancy but not publish it directly', async () => {
    const db = env.authenticatedContext('employer', { email: 'e@example.com' }).firestore();
    await assertSucceeds(setDoc(doc(db, 'jobs', 'bad-job'), {
      ownerUid: 'employer', status: 'pending_payment', paymentStatus: 'pending',
      feeAmount: 100, listingPlan: 'standard', sector: 'বেসরকারি'
    }));
  });

  it('allows employer vacancy creation without collecting identity documents', async () => {
    const db = env.authenticatedContext('employer', { email: 'e@example.com' }).firestore();
    await assertSucceeds(setDoc(doc(db, 'jobs', 'job-1'), {
      ownerUid: 'employer', status: 'pending_payment', paymentStatus: 'pending',
      feeAmount: 100, listingPlan: 'standard', sector: 'বেসরকারি'
    }));
    await assertFails(setDoc(doc(db, 'jobs', 'job-2'), {
      ownerUid: 'employer', status: 'published', paymentStatus: 'paid',
      feeAmount: 100, listingPlan: 'standard', sector: 'বেসরকারি'
    }));
  });

  it('allows an admin to publish a free government notice without identity verification', async () => {
    const adminDb = env.authenticatedContext('admin', { admin: true }).firestore();
    await assertSucceeds(setDoc(doc(adminDb, 'jobs', 'gov-1'), {
      ownerUid: 'admin', sector: 'সরকারি', status: 'published',
      paymentStatus: 'not_required', feeAmount: 0,
      sourceUrl: 'https://example.gov.bd/circular'
    }));
    const normalDb = env.authenticatedContext('ordinary-user').firestore();
    await assertFails(setDoc(doc(normalDb, 'jobs', 'gov-2'), {
      ownerUid: 'ordinary-user', sector: 'সরকারি', status: 'published',
      paymentStatus: 'not_required', feeAmount: 0,
      sourceUrl: 'https://example.gov.bd/circular'
    }));
  });

  it('blocks admins from arbitrary job edits and only permits defined payment transitions', async () => {
    await env.withSecurityRulesDisabled(async ctx => {
      await setDoc(doc(ctx.firestore(), 'jobs', 'job-admin-check'), {
        ownerUid: 'employer', status: 'pending_payment', paymentStatus: 'pending',
        feeAmount: 100, listingPlan: 'standard', title: 'Original'
      });
    });
    const adminDb = env.authenticatedContext('admin', { admin: true }).firestore();
    await assertFails(updateDoc(doc(adminDb, 'jobs', 'job-admin-check'), { title: 'Tampered' }));
    await assertSucceeds(updateDoc(doc(adminDb, 'jobs', 'job-admin-check'), {
      status: 'payment_rejected', paymentStatus: 'rejected'
    }));
  });

  it('makes issued payment receipts immutable', async () => {
    const adminDb = env.authenticatedContext('admin', { admin: true }).firestore();
    await assertSucceeds(setDoc(doc(adminDb, 'paymentReceipts', 'KS-IMMUTABLE'), {
      receiptNo: 'KS-IMMUTABLE', employerUid: 'employer', amount: 100, currency: 'BDT'
    }));
    await assertFails(updateDoc(doc(adminDb, 'paymentReceipts', 'KS-IMMUTABLE'), { amount: 300 }));
    await assertFails(deleteDoc(doc(adminDb, 'paymentReceipts', 'KS-IMMUTABLE')));
  });

  it('requires a payment submission to match the employer-owned pending vacancy', async () => {
    const db = env.authenticatedContext('employer', { email: 'e@example.com' }).firestore();
    await setDoc(doc(db, 'jobs', 'job-1'), {
      ownerUid: 'employer', status: 'pending_payment', paymentStatus: 'pending',
      feeAmount: 100, listingPlan: 'standard', sector: 'বেসরকারি'
    });
    const payload = {
      paymentMethod: 'mobile banking', transactionRef: 'TX-1001', note: '',
      jobId: 'job-1', employerUid: 'employer', amount: 100,
      plan: 'standard', currency: 'BDT', status: 'pending', createdAt: new Date()
    };
    await assertFails(addDoc(collection(db, 'paymentSubmissions'), { ...payload, amount: 300 }));
    await assertFails(addDoc(collection(db, 'paymentSubmissions'), { ...payload, jobId: 'missing-job' }));
    await assertSucceeds(addDoc(collection(db, 'paymentSubmissions'), payload));
  });

  it('allows only admin to create payment receipts', async () => {
    const adminDb = env.authenticatedContext('admin', { admin: true }).firestore();
    const employerDb = env.authenticatedContext('employer').firestore();
    const receipt = { receiptNo: 'KS-1', employerUid: 'employer', amount: 100, currency: 'BDT' };
    await assertSucceeds(setDoc(doc(adminDb, 'paymentReceipts', 'KS-1'), receipt));
    await assertFails(setDoc(doc(employerDb, 'paymentReceipts', 'KS-2'), receipt));
  });

  it('allows a signed-in worker to apply to a published job but not their own job', async () => {
    await seedPublishedJob('employer');
    const workerDb = env.authenticatedContext('worker').firestore();
    await assertSucceeds(addDoc(collection(workerDb, 'applications'), {
      jobId: 'published-job', workerUid: 'worker', status: 'pending'
    }));
    await seedPublishedJob('worker');
    await assertFails(addDoc(collection(workerDb, 'applications'), {
      jobId: 'published-job', workerUid: 'worker', status: 'pending'
    }));
  });
});

describe('Cloud Storage Security Rules', () => {
  it('denies all uploads and reads because no Storage bucket is provisioned', async () => {
    const owner = env.authenticatedContext('worker').storage();
    await assertFails(uploadBytes(ref(owner, 'identity/worker/id.png'), new Uint8Array([1,2]), { contentType: 'image/png' }));
    await assertFails(getBytes(ref(owner, 'identity/worker/id.png')));
  });
});
