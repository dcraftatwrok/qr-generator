import { expect, it } from 'vitest';
import { mapAuthError, oauthCallbackError } from './errors';
it('maps known OAuth errors without reflecting provider text', () => {
 expect(oauthCallbackError('account_not_linked')).toBe('accountNotLinked');
 expect(oauthCallbackError('access_denied')).toBe('oauthCancelled');
 expect(oauthCallbackError('account_already_linked_to_different_user')).toBe('linkFailed');
 expect(oauthCallbackError('email_does_not_match')).toBe('linkFailed');
 expect(oauthCallbackError(undefined)).toBeNull();
 expect(oauthCallbackError('<script>secret</script>')).toBe('unavailable');
 expect(oauthCallbackError(['account_not_linked'])).toBe('unavailable');
 expect(mapAuthError({code:'INVALID_EMAIL_OR_PASSWORD',status:401})).toBe('invalidCredentials');
 expect(mapAuthError({status:429})).toBe('rateLimited');
});
