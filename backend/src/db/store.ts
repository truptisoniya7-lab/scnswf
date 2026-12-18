import fs from 'fs';
import path from 'path';
import { DatabaseState, getInitialSeedData } from './seedData';
import { env } from '../config/env';
import { getFirestoreDb, isFirestoreActive } from './firebase';
import {
  syncDocToFirestore,
  deleteDocFromFirestore,
  seedFirestoreDatabase,
  loadStateFromFirestore,
  FIRESTORE_COLLECTIONS,
} from './firestoreSync';

class UnifiedStore {
  private data: DatabaseState;
  private filePath: string;
  private isFirestoreSynced = false;

  constructor() {
    const dataDir = path.resolve(__dirname, '../../data');
    if (!fs.existsSync(dataDir)) {
      try {
        fs.mkdirSync(dataDir, { recursive: true });
      } catch (err) {
        console.warn('Could not create data directory, using memory only:', err);
      }
    }
    this.filePath = path.join(dataDir, 'db.json');
    this.data = this.loadData();
  }

  private ensureDefaultAdmin(state: DatabaseState): void {
    const initial = getInitialSeedData();
    if (state.users && initial.users.length > 0) {
      const defaultAdmin = initial.users[0];
      const adminIdx = state.users.findIndex(
        (u) => u.id === defaultAdmin.id || u.email.toLowerCase() === defaultAdmin.email.toLowerCase() || u.email.toLowerCase() === 'admin@scnswf.org'
      );
      if (adminIdx === -1) {
        state.users.push(defaultAdmin);
      } else {
        state.users[adminIdx].email = defaultAdmin.email;
        state.users[adminIdx].firstName = defaultAdmin.firstName;
        state.users[adminIdx].lastName = defaultAdmin.lastName;
        state.users[adminIdx].passwordHash = defaultAdmin.passwordHash;
        state.users[adminIdx].salt = defaultAdmin.salt;
        state.users[adminIdx].isActive = true;
        state.users[adminIdx].role = 'super_admin';
        state.users[adminIdx].systemRole = 'superadmin';
        state.users[adminIdx].status = 'active';
      }
    }
  }

  private isTestFixtureEmail(email?: string | null): boolean {
    if (!email) return false;
    const s = String(email).toLowerCase().trim();
    return (
      s === 'rahul.mishra@example.com' ||
      s === 'anita@example.com' ||
      s === 'donor@example.com' ||
      /^volunteer_\d+@example\.com$/.test(s)
    );
  }

  private purgeTestFixtures(state: DatabaseState, deleteFromRemote = false): boolean {
    let changed = false;
    const removeIds = (collectionName: string, ids: string[]) => {
      if (deleteFromRemote) {
        ids.forEach((id) => this.deleteDocument(collectionName, id));
      }
    };

    const fakeVol = (state.volunteerApplications || []).filter((a) => this.isTestFixtureEmail(a.email));
    if (fakeVol.length > 0) {
      state.volunteerApplications = state.volunteerApplications.filter((a) => !this.isTestFixtureEmail(a.email));
      removeIds('volunteerApplications', fakeVol.map((a) => a.id));
      changed = true;
    }

    const fakeIntern = (state.internshipApplications || []).filter((a) => this.isTestFixtureEmail(a.email));
    if (fakeIntern.length > 0) {
      state.internshipApplications = state.internshipApplications.filter((a) => !this.isTestFixtureEmail(a.email));
      removeIds('internshipApplications', fakeIntern.map((a) => a.id));
      changed = true;
    }

    const fakeContacts = (state.contactMessages || []).filter((c) => this.isTestFixtureEmail(c.email));
    if (fakeContacts.length > 0) {
      state.contactMessages = state.contactMessages.filter((c) => !this.isTestFixtureEmail(c.email));
      removeIds('contactMessages', fakeContacts.map((c) => c.id));
      changed = true;
    }

    const fakeDonations = (state.donations || []).filter((d) => this.isTestFixtureEmail(d.donor_email));
    if (fakeDonations.length > 0) {
      const removedIds = new Set(fakeDonations.map((d) => d.id));
      state.donations = state.donations.filter((d) => !removedIds.has(d.id));
      removeIds('donations', Array.from(removedIds));
      const fakeTx = (state.donationTransactions || []).filter((t) => removedIds.has(t.donation_id));
      if (fakeTx.length > 0) {
        state.donationTransactions = state.donationTransactions.filter((t) => !removedIds.has(t.donation_id));
        removeIds('donationTransactions', fakeTx.map((t) => t.id));
      }
      changed = true;
    }

    const fakeSubs = (state.newsletterSubscribers || []).filter((s) => this.isTestFixtureEmail(s.email));
    if (fakeSubs.length > 0) {
      state.newsletterSubscribers = state.newsletterSubscribers.filter((s) => !this.isTestFixtureEmail(s.email));
      removeIds('newsletterSubscribers', fakeSubs.map((s) => s.id));
      changed = true;
    }

    const fakeAudits = (state.auditLogs || []).filter(
      (l) => this.isTestFixtureEmail(l.actor_email) || this.isTestFixtureEmail((l.details as any)?.targetEmail)
    );
    if (fakeAudits.length > 0) {
      state.auditLogs = state.auditLogs.filter(
        (l) => !this.isTestFixtureEmail(l.actor_email) && !this.isTestFixtureEmail((l.details as any)?.targetEmail)
      );
      removeIds('auditLogs', fakeAudits.map((l) => l.id));
      changed = true;
    }

    return changed;
  }

  private loadData(): DatabaseState {
    if (env.NODE_ENV === 'test') {
      const seed = getInitialSeedData();
      seed.volunteerApplications = [];
      seed.internshipApplications = [];
      seed.partnershipRequests = [];
      seed.contactMessages = [];
      seed.donations = [];
      seed.donationTransactions = [];
      return seed;
    }

    try {
      if (fs.existsSync(this.filePath)) {
        const fileContent = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(fileContent);
        const initial = getInitialSeedData();
        const state: DatabaseState = {
          ...initial,
          ...parsed,
        };

        // Ensure default admin from env exists and credentials match current env
        this.ensureDefaultAdmin(state);

        // Initialize application arrays if missing (do not inject mock volunteer applications)
        state.volunteerApplications = state.volunteerApplications || [];
        state.internshipApplications = state.internshipApplications || [];
        state.partnershipRequests = state.partnershipRequests || [];
        state.contactMessages = state.contactMessages || [];
        state.donations = state.donations || [];
        state.campaigns = state.campaigns && state.campaigns.length > 0 ? state.campaigns : initial.campaigns;
        state.donationTransactions = state.donationTransactions || [];

        if (this.purgeTestFixtures(state, false)) {
          this.saveData(state);
        }

        return state;
      }
    } catch (err) {
      console.warn('Error reading db.json, initializing fresh store:', err);
    }
    const seed = getInitialSeedData();
    seed.volunteerApplications = [];
    seed.internshipApplications = [];
    seed.partnershipRequests = [];
    seed.contactMessages = [];
    seed.donations = [];
    seed.donationTransactions = [];
    this.saveData(seed);
    return seed;
  }

  private saveData(state: DatabaseState): void {
    if (env.NODE_ENV === 'test') return;
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(state, null, 2), 'utf-8');
    } catch (err) {
      console.warn('Warning: Failed to persist db.json to disk:', err);
    }
  }

  public getState(): DatabaseState {
    return this.data;
  }

  public update(updater: (state: DatabaseState) => void): DatabaseState {
    updater(this.data);
    this.saveData(this.data);
    return this.data;
  }

  /**
   * Initialize Firestore connection and synchronize state
   */
  public async initFirestore(): Promise<void> {
    if (this.isFirestoreSynced || env.NODE_ENV === 'test') return;

    const db = getFirestoreDb();
    if (!db || !isFirestoreActive()) {
      return;
    }

    try {
      console.log('🔄 Checking Firestore collections in project-ngo-scnswf...');
      const programsCheck = await db.collection('programs').limit(1).get();

      if (programsCheck.empty) {
        console.log('🌱 Firestore collections are empty. Auto-seeding initial NGO data...');
        await seedFirestoreDatabase(db, this.data);
      } else {
        console.log('📥 Loading existing collections from Cloud Firestore...');
        const remoteState = await loadStateFromFirestore(db);
        this.data = {
          ...this.data,
          ...remoteState,
        };
        if (!this.data.campaigns || this.data.campaigns.length === 0) {
          this.data.campaigns = getInitialSeedData().campaigns;
        }
        this.ensureDefaultAdmin(this.data);
        this.isFirestoreSynced = true;
        this.purgeTestFixtures(this.data, true);
        this.saveData(this.data);
        console.log('✅ Local state synchronized with Cloud Firestore.');

        const defaultAdmin = this.data.users.find(
          (u) => u.email.toLowerCase() === env.DEFAULT_ADMIN_EMAIL.toLowerCase()
        );
        if (defaultAdmin) {
          syncDocToFirestore('users', defaultAdmin.id, defaultAdmin).catch((err) => {
            console.warn('[Store] Could not sync default admin to Firestore:', err);
          });
        }
      }

      this.isFirestoreSynced = true;
    } catch (err: any) {
      console.warn('⚠️ Cloud Firestore sync deferred (service credentials required):', err.message || err);
    }
  }

  /**
   * Helper to write a single document to Firestore
   */
  public syncDocument(collectionName: string, docId: string, data: Record<string, any>): void {
    if (env.NODE_ENV === 'test') return;
    if (env.DATA_STORE === 'firebase' || isFirestoreActive()) {
      syncDocToFirestore(collectionName, docId, data).catch((err) => {
        console.warn(`[Store] Firestore sync error for ${collectionName}/${docId}:`, err);
      });
    }
  }

  /**
   * Helper to delete a single document from Firestore
   */
  public deleteDocument(collectionName: string, docId: string): void {
    if (env.NODE_ENV === 'test') return;
    if (env.DATA_STORE === 'firebase' || isFirestoreActive()) {
      deleteDocFromFirestore(collectionName, docId).catch((err) => {
        console.warn(`[Store] Firestore delete error for ${collectionName}/${docId}:`, err);
      });
    }
  }
}

export const dbStore = new UnifiedStore();
