// server_example/fcm_server.js
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// เริ่มต้น Firebase Admin SDK
let serviceAccount;

if (process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
  // สำหรับ Railway deployment (ใช้ environment variable)
  serviceAccount = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
} else {
  // สำหรับ local development (ใช้ไฟล์ JSON)
  serviceAccount = require('./serviceAccountKey.json');
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  // ไม่ต้องใส่ databaseURL เพราะใช้ Cloud Firestore
  // databaseURL: 'https://your-project-id.firebaseio.com'
});

const messaging = admin.messaging();

// ✅ ส่ง notification ไปยัง device token เดียว
app.post('/send-notification', async (req, res) => {
  try {
    const { token, title, body, data } = req.body;

    if (!token || !title || !body) {
      return res.status(400).json({
        error: 'Missing required fields: token, title, body'
      });
    }

    const message = {
      token: token,
      notification: {
        title: title,
        body: body,
      },
      data: data || {},
      android: {
        priority: 'high',
        notification: {
          channelId: 'fcm_channel',
          priority: 'max',
          defaultSound: true,
          defaultVibrateTimings: true,
          defaultLightSettings: true,
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
          },
        },
      },
    };

    const response = await messaging.send(message);
    
    res.json({
      success: true,
      messageId: response,
      message: 'Notification sent successfully'
    });

  } catch (error) {
    console.error('Error sending notification:', error);
    res.status(500).json({
      error: 'Failed to send notification',
      details: error.message
    });
  }
});

// ✅ ส่ง notification ไปยังหลาย devices
app.post('/send-multicast', async (req, res) => {
  try {
    const { tokens, title, body, data } = req.body;

    if (!tokens || !Array.isArray(tokens) || !title || !body) {
      return res.status(400).json({
        error: 'Missing required fields: tokens (array), title, body'
      });
    }

    const message = {
      notification: {
        title: title,
        body: body,
      },
      data: data || {},
      android: {
        priority: 'high',
        notification: {
          channelId: 'fcm_channel',
          priority: 'max',
          defaultSound: true,
          defaultVibrateTimings: true,
          defaultLightSettings: true,
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
          },
        },
      },
    };

    const response = await messaging.sendMulticast({
      tokens: tokens,
      ...message
    });

    res.json({
      success: true,
      successCount: response.successCount,
      failureCount: response.failureCount,
      responses: response.responses,
      message: 'Multicast notification sent'
    });

  } catch (error) {
    console.error('Error sending multicast notification:', error);
    res.status(500).json({
      error: 'Failed to send multicast notification',
      details: error.message
    });
  }
});

// ✅ ส่ง notification ไปยัง topic
app.post('/send-topic-notification', async (req, res) => {
  try {
    const { topic, title, body, data } = req.body;

    if (!topic || !title || !body) {
      return res.status(400).json({
        error: 'Missing required fields: topic, title, body'
      });
    }

    const message = {
      topic: topic,
      notification: {
        title: title,
        body: body,
      },
      data: data || {},
      android: {
        priority: 'high',
        notification: {
          channelId: 'fcm_channel',
          priority: 'max',
          defaultSound: true,
          defaultVibrateTimings: true,
          defaultLightSettings: true,
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
          },
        },
      },
    };

    const response = await messaging.send(message);
    
    res.json({
      success: true,
      messageId: response,
      message: 'Topic notification sent successfully'
    });

  } catch (error) {
    console.error('Error sending topic notification:', error);
    res.status(500).json({
      error: 'Failed to send topic notification',
      details: error.message
    });
  }
});

// ✅ ส่ง notification แบบ scheduled (ใช้ Cloud Functions)
app.post('/schedule-notification', async (req, res) => {
  try {
    const { token, title, body, data, scheduledTime } = req.body;

    if (!token || !title || !body || !scheduledTime) {
      return res.status(400).json({
        error: 'Missing required fields: token, title, body, scheduledTime'
      });
    }

    // ตัวอย่างการส่งไปยัง Cloud Functions สำหรับ scheduled notifications
    // ในที่นี้จะส่งทันที แต่ในความเป็นจริงควรใช้ Cloud Functions
    
    const message = {
      token: token,
      notification: {
        title: title,
        body: body,
      },
      data: {
        ...data,
        scheduledTime: scheduledTime,
        type: 'scheduled'
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'fcm_channel',
          priority: 'max',
          defaultSound: true,
          defaultVibrateTimings: true,
          defaultLightSettings: true,
        },
      },
    };

    const response = await messaging.send(message);
    
    res.json({
      success: true,
      messageId: response,
      message: 'Scheduled notification queued successfully'
    });

  } catch (error) {
    console.error('Error scheduling notification:', error);
    res.status(500).json({
      error: 'Failed to schedule notification',
      details: error.message
    });
  }
});

// ✅ ส่ง health tips notification
app.post('/send-health-tip', async (req, res) => {
  try {
    const { title, body, tipType } = req.body;

    if (!title || !body) {
      return res.status(400).json({
        error: 'Missing required fields: title, body'
      });
    }

    const message = {
      topic: 'health_tips', // ส่งไปยัง users ที่ subscribe topic นี้
      notification: {
        title: title,
        body: body,
      },
      data: {
        type: 'health_tip',
        tipType: tipType || 'general',
        timestamp: new Date().toISOString(),
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'fcm_channel',
          priority: 'max',
          defaultSound: true,
          defaultVibrateTimings: true,
          defaultLightSettings: true,
          icon: '@mipmap/ic_launcher',
          color: '#0047BA',
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
            category: 'health_tip',
          },
        },
      },
    };

    const response = await messaging.send(message);
    
    res.json({
      success: true,
      messageId: response,
      message: 'Health tip notification sent successfully'
    });

  } catch (error) {
    console.error('Error sending health tip:', error);
    res.status(500).json({
      error: 'Failed to send health tip',
      details: error.message
    });
  }
});

// ✅ ส่ง medicine reminder
app.post('/send-medicine-reminder', async (req, res) => {
  try {
    const { token, medicineName, dosage, time } = req.body;

    if (!token || !medicineName || !dosage || !time) {
      return res.status(400).json({
        error: 'Missing required fields: token, medicineName, dosage, time'
      });
    }

    const message = {
      token: token,
      notification: {
        title: '⏰ แจ้งเตือนทานยา',
        body: 'ถึงเวลาทาน $medicineName $dosage แล้ว',
      },
      data: {
        type: 'medicine_reminder',
        medicineName: medicineName,
        dosage: dosage,
        time: time,
        timestamp: new Date().toISOString(),
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'fcm_channel',
          priority: 'max',
          defaultSound: true,
          defaultVibrateTimings: true,
          defaultLightSettings: true,
          icon: '@mipmap/ic_launcher',
          color: '#0047BA',
          actions: [
            {
              title: 'ทานแล้ว',
              action: 'medicine_taken',
            },
            {
              title: 'เลื่อนเวลา',
              action: 'snooze',
            },
          ],
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
            category: 'medicine_reminder',
          },
        },
      },
    };

    const response = await messaging.send(message);
    
    res.json({
      success: true,
      messageId: response,
      message: 'Medicine reminder sent successfully'
    });

  } catch (error) {
    console.error('Error sending medicine reminder:', error);
    res.status(500).json({
      error: 'Failed to send medicine reminder',
      details: error.message
    });
  }
});

// ✅ ส่ง medicine reminder แบบ batch (หลายยาพร้อมกัน)
app.post('/send-batch-medicine-reminders', async (req, res) => {
  try {
    const { reminders } = req.body;

    if (!reminders || !Array.isArray(reminders)) {
      return res.status(400).json({
        error: 'Missing required field: reminders (array)'
      });
    }

    const results = [];
    let successCount = 0;
    let failureCount = 0;

    for (const reminder of reminders) {
      try {
        const { token, medicineName, dosage, time, medicineId } = reminder;
        
        if (!token || !medicineName || !dosage || !time) {
          results.push({
            medicineId,
            success: false,
            error: 'Missing required fields'
          });
          failureCount++;
          continue;
        }

        const message = {
          token: token,
          notification: {
            title: '⏰ แจ้งเตือนทานยา',
            body: 'ถึงเวลาทาน $medicineName $dosage แล้ว',
          },
          data: {
            type: 'medicine_reminder',
            medicineId: medicineId,
            medicineName: medicineName,
            dosage: dosage,
            time: time,
            timestamp: new Date().toISOString(),
          },
          android: {
            priority: 'high',
            notification: {
              channelId: 'fcm_channel',
              priority: 'max',
              defaultSound: true,
              defaultVibrateTimings: true,
              defaultLightSettings: true,
              icon: '@mipmap/ic_launcher',
              color: '#0047BA',
            },
          },
        };

        const response = await messaging.send(message);
        
        results.push({
          medicineId,
          success: true,
          messageId: response
        });
        successCount++;

      } catch (error) {
        results.push({
          medicineId: reminder.medicineId,
          success: false,
          error: error.message
        });
        failureCount++;
      }
    }

    res.json({
      success: true,
      summary: {
        total: reminders.length,
        successCount,
        failureCount
      },
      results
    });

  } catch (error) {
    console.error('Error sending batch medicine reminders:', error);
    res.status(500).json({
      error: 'Failed to send batch medicine reminders',
      details: error.message
    });
  }
});

// ✅ ส่ง medicine reminder ตามเวลา (สำหรับ cron job)
app.post('/send-scheduled-medicine-reminders', async (req, res) => {
  try {
    const { currentTime, userId } = req.body;

    if (!currentTime || !userId) {
      return res.status(400).json({
        error: 'Missing required fields: currentTime, userId'
      });
    }

    // ตัวอย่าง: ส่ง reminders สำหรับเวลาปัจจุบัน
    // ในความเป็นจริงควรดึงข้อมูลจาก database
    
    const mockReminders = [
      {
        token: 'FCM_TOKEN_HERE',
        medicineName: 'Paracetamol',
        dosage: '500mg',
        time: '09:00',
        medicineId: 'med_001'
      }
    ];

    const results = [];
    for (const reminder of mockReminders) {
      try {
        const message = {
          token: reminder.token,
          notification: {
            title: '⏰ แจ้งเตือนทานยา',
            body: 'ถึงเวลาทาน ${reminder.medicineName} ${reminder.dosage} แล้ว',
          },
          data: {
            type: 'scheduled_medicine_reminder',
            medicineId: reminder.medicineId,
            medicineName: reminder.medicineName,
            dosage: reminder.dosage,
            time: reminder.time,
            timestamp: new Date().toISOString(),
            userId: userId
          },
          android: {
            priority: 'high',
            notification: {
              channelId: 'fcm_channel',
              priority: 'max',
              defaultSound: true,
              defaultVibrateTimings: true,
              defaultLightSettings: true,
            },
          },
        };

        const response = await messaging.send(message);
        results.push({
          medicineId: reminder.medicineId,
          success: true,
          messageId: response
        });

      } catch (error) {
        results.push({
          medicineId: reminder.medicineId,
          success: false,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      currentTime: currentTime,
      userId: userId,
      results
    });

  } catch (error) {
    console.error('Error sending scheduled medicine reminders:', error);
    res.status(500).json({
      error: 'Failed to send scheduled medicine reminders',
      details: error.message
    });
  }
});

// ✅ ดูข้อมูล FCM
app.get('/fcm-info', async (req, res) => {
  try {
    res.json({
      success: true,
      info: {
        service: 'Firebase Cloud Messaging Server',
        version: '1.0.0',
        endpoints: [
          'POST /send-notification',
          'POST /send-multicast',
          'POST /send-topic-notification',
          'POST /schedule-notification',
          'POST /send-health-tip',
          'POST /send-medicine-reminder',
          'GET /fcm-info'
        ]
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get FCM info',
      details: error.message
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 FCM Server running on port ${PORT}`);
  console.log(`📱 Endpoints:`);
  console.log(`   POST /send-notification - ส่ง notification ไปยัง device เดียว`);
  console.log(`   POST /send-multicast - ส่ง notification ไปยังหลาย devices`);
  console.log(`   POST /send-topic-notification - ส่ง notification ไปยัง topic`);
  console.log(`   POST /schedule-notification - ตั้งเวลา notification`);
  console.log(`   POST /send-health-tip - ส่ง health tip`);
  console.log(`   POST /send-medicine-reminder - ส่ง medicine reminder`);
  console.log(`   GET /fcm-info - ดูข้อมูล server`);
});

module.exports = app;
