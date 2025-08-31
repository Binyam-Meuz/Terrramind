const SibApiV3Sdk = require('sib-api-v3-sdk');

const client = SibApiV3Sdk.ApiClient.instance;
client.authentications['api-key'].apiKey = process.env.BREVO_API_KEY;

const tranEmailApi = new SibApiV3Sdk.TransactionalEmailsApi();

/**
 * sendOTP - sends OTP email using Brevo
 * @param {string} email - recipient email
 * @param {string} code - OTP code to send
 */
async function sendOTP(email, code) {
  const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();
  sendSmtpEmail.to = [{ email }];
  sendSmtpEmail.sender = { email: 'muuzbini@gmail.com', name: 'TerraMind' };
  sendSmtpEmail.subject = 'Your TerraMind OTP Code';
  sendSmtpEmail.htmlContent = `<p>Your OTP code is: <strong>${code}</strong>. It expires in 10 minutes.</p>`;

  try {
    const response = await tranEmailApi.sendTransacEmail(sendSmtpEmail);
    console.log('OTP sent successfully ✅', response);
    return response;
  } catch (err) {
    console.error('Error sending OTP ❌', err);
    throw err;
  }
}

module.exports = sendOTP;
