import { readFileSync } from 'node:fs';
import { before, after, beforeEach, describe, it } from 'mocha';
import { strict as assert } from 'node:assert';
import {
  initializeTestEnvironment, assertSucceeds, assertFails
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, addDoc, collection, updateDoc, deleteDoc } from 'firebase/firestore';

const projectId = 'demo-kajer-sathi';
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync('firestore.rules', 'utf8') }
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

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

  it('allows only an admin-approved employer to create a pending vacancy', async () => {
    await env.withSecurityRulesDisabled(async ctx => { await setDoc(doc(ctx.firestore(), 'users', 'employer'), {name:'Employer',email:'e@example.com',role:'employer'}); });
    const db = env.authenticatedContext('employer', { email: 'e@example.com' }).firestore();
    await assertSucceeds(setDoc(doc(db, 'jobs', 'bad-job'), {
      ownerUid: 'employer', status: 'pending_payment', paymentStatus: 'pending',
      feeAmount: 100, listingPlan: 'standard', sector: 'বেসরকারি'
    }));
  });

  it('allows approved employer vacancy creation without collecting identity documents', async () => {
    await env.withSecurityRulesDisabled(async ctx => { await setDoc(doc(ctx.firestore(), 'users', 'employer'), {name:'Employer',email:'e@example.com',role:'employer'}); });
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

  it('blocks ordinary users and unapproved accounts from creating paid jobs', async () => {
    const db = env.authenticatedContext('ordinary').firestore();
    await assertFails(setDoc(doc(db, 'jobs', 'blocked-job'), {ownerUid:'ordinary',status:'pending_payment',paymentStatus:'pending',feeAmount:100,listingPlan:'standard',sector:'বেসরকারি'}));
    const employerDb = env.authenticatedContext('unapproved').firestore();
    await env.withSecurityRulesDisabled(async ctx => { await setDoc(doc(ctx.firestore(), 'users', 'unapproved'), {name:'Applicant',email:'u@example.com',roleRequest:'employer'}); });
    await assertFails(setDoc(doc(employerDb, 'jobs', 'blocked-job-2'), {ownerUid:'unapproved',status:'pending_payment',paymentStatus:'pending',feeAmount:100,listingPlan:'standard',sector:'বেসরকারি'}));
  });

  it('prevents users from self-assigning employer roles and lets admins approve requests', async () => {
    const userDb = env.authenticatedContext('u1',{email:'u1@example.com'}).firestore();
    await setDoc(doc(userDb,'users','u1'),{name:'User',email:'u1@example.com',createdAt:new Date()});
    await assertSucceeds(updateDoc(doc(userDb,'users','u1'),{roleRequest:'employer'}));
    await assertFails(updateDoc(doc(userDb,'users','u1'),{role:'employer'}));
    const adminDb=env.authenticatedContext('admin',{admin:true}).firestore();
    await assertSucceeds(updateDoc(doc(adminDb,'users','u1'),{role:'employer',roleRequest:'approved',roleApprovedAt:new Date()}));
  });

  it('allows signed-in users to read the public worker directory but not edit other workers', async () => {
    await env.withSecurityRulesDisabled(async ctx => { await setDoc(doc(ctx.firestore(),'workers','worker1'),{name:'Worker',skill:'Electrician'}); });
    const db=env.authenticatedContext('visitor').firestore();
    await assertSucceeds(getDoc(doc(db,'workers','worker1')));
    await assertFails(updateDoc(doc(db,'workers','worker1'),{name:'Tampered'}));
  });

  it('keeps worker directory documents limited to public profile fields and blocks email exposure', async () => {
    const db=env.authenticatedContext('worker1',{email:'private@example.com'}).firestore();
    await assertFails(setDoc(doc(db,'workers','worker1'),{uid:'worker1',name:'Worker',skill:'Electrician',location:'Tongi',phone:'01700000000',email:'private@example.com',updatedAt:new Date()}));
    await assertSucceeds(setDoc(doc(db,'workers','worker1'),{uid:'worker1',name:'Worker',skill:'Electrician',location:'Tongi',phone:'01700000000',updatedAt:new Date()}));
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
    await env.withSecurityRulesDisabled(async ctx => { await setDoc(doc(ctx.firestore(), 'users', 'employer'), {name:'Employer',email:'e@example.com',role:'employer'}); });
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

  it('allows an admin to close a published job only with a reason and audit fields', async () => {
    await seedPublishedJob('employer');
    const adminDb = env.authenticatedContext('admin', { admin: true }).firestore();
    await assertFails(updateDoc(doc(adminDb, 'jobs', 'published-job'), { status: 'closed' }));
    await assertSucceeds(updateDoc(doc(adminDb, 'jobs', 'published-job'), {
      status: 'closed', moderationReason: 'Suspicious recruitment details',
      moderatedAt: new Date(), moderatedBy: 'admin'
    }));
    const employerDb = env.authenticatedContext('employer').firestore();
    await assertFails(updateDoc(doc(employerDb, 'jobs', 'published-job'), {
      status: 'closed', moderationReason: 'Trying to impersonate admin',
      moderatedAt: new Date(), moderatedBy: 'admin'
    }));
  });

  it('allows users to report published jobs and requires admin audit details to resolve reports', async () => {
    await seedPublishedJob('employer');
    const reporterDb = env.authenticatedContext('reporter').firestore();
    const reportRef = doc(reporterDb, 'jobReports', 'report-1');
    await assertSucceeds(setDoc(reportRef, {
      jobId: 'published-job', reporterUid: 'reporter',
      reason: 'Employer asks for money before interview',
      status: 'open', createdAt: new Date()
    }));
    await assertFails(updateDoc(reportRef, {
      status: 'dismissed', reviewedAt: new Date(),
      reviewedBy: 'reporter', reviewNote: 'Not enough evidence'
    }));
    const adminDb = env.authenticatedContext('admin', { admin: true }).firestore();
    await assertFails(updateDoc(doc(adminDb, 'jobReports', 'report-1'), {
      status: 'action_taken', reviewedAt: new Date(), reviewedBy: 'admin'
    }));
    await assertSucceeds(updateDoc(doc(adminDb, 'jobReports', 'report-1'), {
      status: 'action_taken', reviewedAt: new Date(),
      reviewedBy: 'admin', reviewNote: 'Reported employer and closed the listing'
    }));
    await assertFails(updateDoc(doc(adminDb, 'jobReports', 'report-1'), {
      status: 'dismissed', reviewedAt: new Date(),
      reviewedBy: 'admin', reviewNote: 'Trying to change a completed review'
    }));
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

