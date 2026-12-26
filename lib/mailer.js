// Sends the one-time codes through a Gmail account.

const nodemailer = require("nodemailer");
const env = require("../config/env");

const canSendMail = Boolean(env.mail.user && env.mail.password);

const transport = canSendMail
    ? nodemailer.createTransport({ service: "gmail", auth: { user: env.mail.user, pass: env.mail.password } })
    : null;

const PURPOSE = {
    "sign-in": "sign in",
    "email-verification": "confirm your email address",
    "forget-password": "set a new password"
};

async function sendCode({ email, otp, type }) {
    const purpose = PURPOSE[type] || "continue";

    if (!transport) {
        if (env.isProduction) {
            throw new Error("Can't send codes: GMAIL_USER and GMAIL_APP_PASSWORD are not set");
        }
        console.log(`[code] ${email} can ${purpose} with ${otp}`);
        return;
    }

    await transport.sendMail({
        from: { name: "ExpenseTracker", address: env.mail.user },
        to: email,
        subject: `${otp} is your ExpenseTracker code`,
        text: `Use ${otp} to ${purpose}. It works for 5 minutes.\n\nIf you didn't ask for this, you can ignore it.`,
        html: `
            <div style="font-family:system-ui,sans-serif;font-size:16px;line-height:24px;color:#111214;max-width:420px">
                <p>Use this code to ${purpose}. It works for 5 minutes.</p>
                <p style="margin:24px 0">
                    <span style="display:inline-block;padding:20px 28px;border-radius:24px;background:#cef62e;color:#111214;font-size:36px;line-height:40px;letter-spacing:6px">${otp}</span>
                </p>
                <p style="color:#696b70;font-size:14px">If you didn't ask for this, you can ignore it.</p>
            </div>`
    });
}

module.exports = { sendCode, canSendMail };
