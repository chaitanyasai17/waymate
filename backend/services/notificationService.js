import { dbRun } from '../database.js';

export const sendNotification = async (userId, title, message) => {
  try {
    // 1. Log to server console to simulate email / SMS notification
    console.log(`\n=================== NOTIFICATION SYSTEM ===================`);
    console.log(`To User ID: ${userId}`);
    console.log(`Title: ${title}`);
    console.log(`Message: ${message}`);
    console.log(`===========================================================\n`);

    // 2. Insert into DB for In-App Notifications
    await dbRun(
      'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)',
      [userId, title, message]
    );
  } catch (error) {
    console.error('Error sending notification:', error);
  }
};
