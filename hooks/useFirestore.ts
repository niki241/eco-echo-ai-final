import { useState, useEffect, useCallback } from 'react';
import { db } from '../firebaseConfig.ts'; // Import the compat db instance

// Type for Firestore documents, assuming all documents will have an 'id' string.
interface FirestoreDocument {
  id: string;
  [key: string]: any;
}

// Define a local type for Firestore WhereFilterOp, since the global firebase type is not accessible here.
type FirestoreWhereFilterOp = '==' | '<' | '<=' | '>' | '>=' | '!=' | 'array-contains' | 'array-contains-any' | 'in' | 'not-in';

// Custom type for query constraints as SDK types are no longer imported
interface CustomQueryConstraint {
  type: 'orderBy' | 'limit' | 'where';
  field?: string; // For orderBy, where
  direction?: 'asc' | 'desc'; // For orderBy
  value?: any; // For limit, where
  // Use the locally defined FirestoreWhereFilterOp type
  operator?: FirestoreWhereFilterOp; // For where (e.g., '==', '<', 'array-contains')
}

// Hook to get real-time collection data
export const useCollection = <T extends FirestoreDocument>(
  collectionName: string,
  // This now expects an array of custom constraint objects, not Firebase SDK QueryConstraint functions.
  // Update calls to useCollection in App.tsx if you uncomment query constraints.
  customQueryConstraints: CustomQueryConstraint[] = []
) => {
  const [documents, setDocuments] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!db) {
      setError("Firestore database not initialized. Cannot fetch collection.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    // Cast currentQuery to any because the 'firebase' namespace is not globally typed in this context.
    let currentQuery: any = db.collection(collectionName);

    customQueryConstraints.forEach(constraint => {
      if (constraint.type === 'orderBy' && constraint.field && constraint.direction) {
        currentQuery = currentQuery.orderBy(constraint.field, constraint.direction);
      } else if (constraint.type === 'limit' && typeof constraint.value === 'number') {
        currentQuery = currentQuery.limit(constraint.value);
      } else if (constraint.type === 'where' && constraint.field && constraint.operator && constraint.value !== undefined) {
        currentQuery = currentQuery.where(constraint.field, constraint.operator, constraint.value);
      }
      // Add other constraint types as needed (e.g., startAt, endAt, etc.)
    });

    const unsubscribe = currentQuery.onSnapshot((snapshot) => {
      const results: T[] = [];
      snapshot.forEach((doc) => {
        results.push({ ...doc.data(), id: doc.id } as T);
      });
      setDocuments(results);
      setLoading(false);
    }, (err: any) => { // Cast error to any
      setError(err.message);
      setLoading(false);
      console.error("Firestore useCollection error:", err);
    });

    return () => unsubscribe();
  }, [collectionName, JSON.stringify(customQueryConstraints)]); // Dependency array to re-run on query changes

  return { documents, loading, error };
};

// Hook to get real-time document data
export const useDocument = <T extends FirestoreDocument>(
  collectionName: string,
  docId: string | null | undefined
) => {
  const [document, setDocument] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!db) {
      setError("Firestore database not initialized. Cannot fetch document.");
      setLoading(false);
      return;
    }

    if (!docId) {
      setDocument(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const docRef = db.collection(collectionName).doc(docId); // Use compat doc reference

    const unsubscribe = docRef.onSnapshot((snapshot) => {
      if (snapshot.exists) { // .exists is a property in compat
        setDocument({ ...snapshot.data(), id: snapshot.id } as T);
      } else {
        setDocument(null);
      }
      setLoading(false);
    }, (err: any) => { // Cast error to any
      setError(err.message);
      setLoading(false);
      console.error("Firestore useDocument error:", err);
    });

    return () => unsubscribe();
  }, [collectionName, docId]);

  return { document, loading, error };
};

// Hook for Firestore mutations (add, update, delete, set)
export const useFirestore = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addDocument = useCallback(async (collectionName: string, data: object) => {
    if (!db) {
      setError("Firestore database not initialized. Cannot add document.");
      throw new Error("Firestore service not available.");
    }
    setLoading(true);
    setError(null);
    try {
      const colRef = db.collection(collectionName);
      const docRef = await colRef.add(data); // Use colRef.add in compat
      setLoading(false);
      return docRef.id;
    } catch (e: any) { // Cast error to any
      setError(e.message);
      setLoading(false);
      console.error("Firestore addDocument error:", e);
      throw e;
    }
  }, []);

  const updateDocument = useCallback(async (collectionName: string, docId: string, data: object) => {
    if (!db) {
      setError("Firestore database not initialized. Cannot update document.");
      throw new Error("Firestore service not available.");
    }
    setLoading(true);
    setError(null);
    try {
      const docRef = db.collection(collectionName).doc(docId); // Use compat doc reference
      await docRef.update(data); // Use docRef.update in compat
      setLoading(false);
    } catch (e: any) { // Cast error to any
      setError(e.message);
      setLoading(false);
      console.error("Firestore updateDocument error:", e);
      throw e;
    }
  }, []);

  const setDocument = useCallback(async (collectionName: string, docId: string, data: object, merge: boolean = true) => {
    if (!db) {
      setError("Firestore database not initialized. Cannot set document.");
      throw new Error("Firestore service not available.");
    }
    setLoading(true);
    setError(null);
    try {
      const docRef = db.collection(collectionName).doc(docId);
      await docRef.set(data, { merge }); // Use docRef.set with merge option
      setLoading(false);
    } catch (e: any) {
      setError(e.message);
      setLoading(false);
      console.error("Firestore setDocument error:", e);
      throw e;
    }
  }, []);

  const deleteDocument = useCallback(async (collectionName: string, docId: string) => {
    if (!db) {
      setError("Firestore database not initialized. Cannot delete document.");
      throw new Error("Firestore service not available.");
    }
    setLoading(true);
    setError(null);
    try {
      const docRef = db.collection(collectionName).doc(docId); // Use compat doc reference
      await docRef.delete(); // Use docRef.delete in compat
      setLoading(false);
    } catch (e: any) { // Cast error to any
      setError(e.message);
      setLoading(false);
      console.error("Firestore deleteDocument error:", e);
      throw e;
    }
  }, []);

  return { addDocument, updateDocument, deleteDocument, setDocument, loading, error }; // Export setDocument
};