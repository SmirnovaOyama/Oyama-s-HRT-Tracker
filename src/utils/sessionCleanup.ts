export interface SessionStorageLike {
    removeItem(key: string): void;
}

/**
 * Drop this device's auth session without touching the account's health data.
 * Signing out and deleting an account both promise the local records stay put;
 * only the credentials are removed here.
 */
export const clearSessionStorage = (storage: SessionStorageLike): void => {
    storage.removeItem('auth_token');
    storage.removeItem('auth_user');
};
