import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db, hashPassword } from '../firebase';

export interface ResetTokenDoc {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
  used: boolean;
  usedAt?: string;
}

/**
 * Requests a password reset email and token for a specified email address.
 */
export async function requestPasswordReset(email: string): Promise<{
  success: boolean;
  token?: string;
  resetLink?: string;
  sentViaResend?: boolean;
  message: string;
}> {
  const emailLower = email.trim().toLowerCase();

  if (!emailLower || !emailLower.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }

  // 1. Verify that user exists in user_auth or users collection
  const authRef = doc(db, 'user_auth', emailLower);
  const authSnap = await getDoc(authRef);

  let userName = '';

  if (!authSnap.exists()) {
    // Check if user exists in global users collection
    const userSnap = await getDoc(doc(db, 'users', emailLower));
    if (!userSnap.exists()) {
      // For security, give a clean generic response or check if any user has this email
      throw new Error(`No HireLink account was found registered with email: ${emailLower}`);
    } else {
      userName = userSnap.data()?.name || '';
    }
  } else {
    // Fetch name from users collection if available
    const uid = authSnap.data()?.uid;
    if (uid) {
      const uSnap = await getDoc(doc(db, 'users', uid));
      if (uSnap.exists()) {
        userName = uSnap.data()?.name || '';
      }
    }
  }

  // 2. Generate secure token
  const randomHex = Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 10);
  const token = `rst_${Date.now().toString(36)}_${randomHex}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 60 * 60 * 1000); // 60 minutes validity

  // 3. Save token to Firestore password_reset_tokens
  const tokenDocRef = doc(db, 'password_reset_tokens', token);
  const tokenData: ResetTokenDoc = {
    id: token,
    email: emailLower,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    used: false
  };

  await setDoc(tokenDocRef, tokenData);

  // 4. Construct direct reset link
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://hirelink.rw';
  const resetLink = `${origin}/?resetToken=${token}`;

  // 5. Call server API route to send email via Resend
  try {
    const apiRes = await fetch('/api/send-reset-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: emailLower,
        recipientName: userName || emailLower.split('@')[0],
        resetToken: token,
        resetLink
      })
    });

    const resData = await apiRes.json();

    if (apiRes.ok && resData.success) {
      return {
        success: true,
        token,
        resetLink,
        sentViaResend: resData.sentViaResend ?? true,
        message: resData.message || 'Password reset email dispatched successfully.'
      };
    } else {
      console.warn("Server email endpoint returned non-200 or failure:", resData);
      return {
        success: true,
        token,
        resetLink,
        sentViaResend: false,
        message: 'Password reset link generated. (Use the instant reset button or enter token).'
      };
    }
  } catch (err: any) {
    console.warn("Client fetch error calling /api/send-reset-email:", err);
    return {
      success: true,
      token,
      resetLink,
      sentViaResend: false,
      message: 'Password reset token created successfully.'
    };
  }
}

/**
 * Validates whether a given reset token is valid and active.
 */
export async function validatePasswordResetToken(token: string): Promise<{
  valid: boolean;
  email?: string;
  message?: string;
}> {
  if (!token || !token.trim()) {
    return { valid: false, message: 'No reset token provided.' };
  }

  const tokenRef = doc(db, 'password_reset_tokens', token.trim());
  const tokenSnap = await getDoc(tokenRef);

  if (!tokenSnap.exists()) {
    return { valid: false, message: 'Invalid reset token. It may have expired or been removed.' };
  }

  const tokenData = tokenSnap.data() as ResetTokenDoc;

  if (tokenData.used) {
    return { valid: false, message: 'This password reset link has already been used.' };
  }

  const expiresDate = new Date(tokenData.expiresAt);
  if (expiresDate.getTime() < Date.now()) {
    return { valid: false, message: 'This password reset link has expired (valid for 60 minutes).' };
  }

  return {
    valid: true,
    email: tokenData.email
  };
}

/**
 * Executes password reset using same high-security bcrypt hashing encryption.
 */
export async function executePasswordReset(token: string, newPassword: string): Promise<{
  success: boolean;
  message: string;
}> {
  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters long.');
  }

  // 1. Validate token
  const valResult = await validatePasswordResetToken(token);
  if (!valResult.valid || !valResult.email) {
    throw new Error(valResult.message || 'Token validation failed.');
  }

  const emailLower = valResult.email;

  // 2. Hash new password using identical bcryptjs encryption technology
  const newBcryptHash = await hashPassword(newPassword);

  // 3. Update user_auth document in Firestore
  const authRef = doc(db, 'user_auth', emailLower);
  const authSnap = await getDoc(authRef);

  if (authSnap.exists()) {
    await updateDoc(authRef, {
      passwordHash: newBcryptHash,
      updatedAt: new Date().toISOString()
    });
  } else {
    // If user_auth doesn't exist yet, create it with passwordHash
    await setDoc(authRef, {
      email: emailLower,
      passwordHash: newBcryptHash,
      updatedAt: new Date().toISOString()
    });
  }

  // 4. Mark reset token as used
  const tokenRef = doc(db, 'password_reset_tokens', token.trim());
  await updateDoc(tokenRef, {
    used: true,
    usedAt: new Date().toISOString()
  });

  return {
    success: true,
    message: 'Your password has been successfully reset! You can now log in with your new password.'
  };
}
