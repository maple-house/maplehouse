import { AppError } from "@/utils/error/AppError";
import transporter from "./config";
import {YEAR_EST, APP_NAME, SUPPORT_MAIL} from "@/constants/constants"

async function lockdown_mail(email : string,name : string,time : Date, location : string, device : string, ip : string) {
    try {
        const info = await transporter.sendMail({
            from: 'info@maplehouse.in', // sender address
            to: email, // list of recipients
            subject: "Suspicious login detected", // subject line
            html: template(name,time,location,device,ip), // HTML body
        });
    } catch (error : any) {
        throw new AppError(error.message, false);
    }
}

export {lockdown_mail}



function template(name : string,time : Date, location : string, device : string, ip : string) {

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>Suspicious login attempt</title>
  <!--[if !mso]><!-->
  <link href="https://fonts.googleapis.com/css2?family=Aleo:wght@400;600;700&display=swap" rel="stylesheet">
  <!--<![endif]-->
  <style>
    body { margin:0; padding:0; width:100% !important; background:#E5D7C5; }
    table { border-collapse:collapse; }
    img { border:0; outline:none; text-decoration:none; display:block; }
    @media only screen and (max-width:620px) {
      .container { width:100% !important; }
      .px { padding-left:24px !important; padding-right:24px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#E5D7C5;">

  <!-- Preheader -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#E5D7C5;font-size:1px;line-height:1px;">
    Someone tried to log into your account. If this wasn’t you, secure it now.
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#E5D7C5;">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table role="presentation" class="container" width="560" cellpadding="0" cellspacing="0" border="0" style="width:560px;max-width:560px;">

          <!-- Logo -->
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <!-- Replace with a hosted PNG export of your SVG (email clients don't support inline SVG) -->
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td style="background:#FBF7F1;border:2px solid #77442F;border-radius:16px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">

                <!-- Alert banner -->
                <tr>
                  <td align="center" bgcolor="#77442F" style="background:#77442F;border-radius:13px 13px 0 0;padding:14px 24px;font-family:'Aleo',Georgia,'Times New Roman',serif;font-size:13px;line-height:20px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#E5D7C5;">
                    ⚠ Security Alert
                  </td>
                </tr>

                <tr>
                  <td class="px" align="center" style="padding:36px 40px 8px;font-family:'Aleo',Georgia,'Times New Roman',serif;color:#77442F;">
                    <h1 style="margin:0;font-size:26px;line-height:34px;font-weight:700;color:#77442F;">Unusual login attempt</h1>
                  </td>
                </tr>

                <tr>
                  <td class="px" align="center" style="padding:8px 40px 24px;font-family:'Aleo',Georgia,'Times New Roman',serif;font-size:16px;line-height:26px;color:#77442F;">
                    Hi ${name}, we noticed someone trying to log into your account. Here are the details:
                  </td>
                </tr>

                <!-- Details -->
                <tr>
                  <td class="px" style="padding:0 40px 24px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#E5D7C5;border-radius:12px;">
                      <tr>
                        <td style="padding:20px 24px;font-family:'Aleo',Georgia,'Times New Roman',serif;font-size:14px;line-height:22px;color:#77442F;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                            <tr>
                              <td style="padding:6px 0;font-weight:700;width:38%;vertical-align:top;">Time</td>
                              <td style="padding:6px 0;">${time.toLocaleString('en-IN', {timeZone: 'Asia/Kolkata'})}</td>
                            </tr>
                            <tr>
                              <td style="padding:6px 0;font-weight:700;vertical-align:top;">Location</td>
                              <td style="padding:6px 0;">${location}</td>
                            </tr>
                            <tr>
                              <td style="padding:6px 0;font-weight:700;vertical-align:top;">Device</td>
                              <td style="padding:6px 0;">${device}</td>
                            </tr>
                            <tr>
                              <td style="padding:6px 0;font-weight:700;vertical-align:top;">IP address</td>
                              <td style="padding:6px 0;">${ip}</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <tr>
                  <td class="px" align="center" style="padding:0 40px 8px;font-family:'Aleo',Georgia,'Times New Roman',serif;font-size:15px;line-height:24px;color:#77442F;">
                    <strong>If this was you</strong>, no action is needed.<br>
                    <strong>If it wasn’t</strong>, someone may know your password. Please change it right away.
                  </td>
                </tr>

                <tr>
                  <td class="px" style="padding:24px 40px 0;">
                    <div style="height:1px;line-height:1px;background:#E5D7C5;">&nbsp;</div>
                  </td>
                </tr>

                <tr>
                  <td class="px" align="center" style="padding:20px 40px 36px;font-family:'Aleo',Georgia,'Times New Roman',serif;font-size:13px;line-height:21px;color:#77442F;">
                    We recommend changing your password and enabling two-factor authentication.<br>
                    Need help? Contact us at <a href="mailto:${SUPPORT_MAIL}" style="color:#77442F;font-weight:700;">${SUPPORT_MAIL}</a>.
                  </td>
                </tr>

              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:24px 16px 0;font-family:'Aleo',Georgia,'Times New Roman',serif;font-size:12px;line-height:20px;color:#77442F;">
              © ${YEAR_EST} ${APP_NAME}. All rights reserved.<br>
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>
</body>
</html>`


}