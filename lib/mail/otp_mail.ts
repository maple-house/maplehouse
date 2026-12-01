import { AppError } from "@/utils/error/AppError";
import transporter from "./config";
import { APP_NAME, YEAR_EST } from "@/constants/constants";

async function otp_mail(email : string, otp : string, name : string) {
    try {
        const info = await transporter.sendMail({
            from: 'info@maplehouse.in', // sender address
            to: email, // list of recipients
            subject: "OTP for login", // subject line
            html: template(otp, name), // HTML body
        });
    } catch (error : any) {
        throw new AppError(error.message, false);
    }
}

export {otp_mail}


function template( otp : string, name : string) { 

    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>Your ${APP_NAME} verification code</title>
    <!--[if !mso]><!-->
    <link
      href="https://fonts.googleapis.com/css2?family=Aleo:wght@400;600;700&display=swap"
      rel="stylesheet"
    />
    <!--<![endif]-->
    <style>
      body {
        margin: 0;
        padding: 0;
        background-color: #e5d7c5;
      }
      table {
        border-collapse: collapse;
      }
      img {
        border: 0;
        display: block;
      }
      @media only screen and (max-width: 520px) {
        .container {
          width: 100% !important;
        }
        .px {
          padding-left: 24px !important;
          padding-right: 24px !important;
        }
        .otp {
          font-size: 32px !important;
          letter-spacing: 8px !important;
        }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: #e5d7c5">
    <!-- Preheader (hidden preview text) -->
    <div
      style="
        display: none;
        max-height: 0;
        overflow: hidden;
        opacity: 0;
        color: #e5d7c5;
      "
    >
      Your ${APP_NAME} code is {{otp_code}}. It expires in {{expiry_minutes}}
      minutes.
    </div>

    <table
      role="presentation"
      width="100%"
      cellpadding="0"
      cellspacing="0"
      style="background-color: #e5d7c5"
    >
      <tr>
        <td align="center" style="padding: 40px 16px">
          <table
            role="presentation"
            class="container"
            width="560"
            cellpadding="0"
            cellspacing="0"
            style="
              width: 560px;
              max-width: 560px;
              background-color: #fbf7f1;
              border-radius: 12px;
              overflow: hidden;
            "
          >
            <!-- Accent bar -->
            <tr>
              <td
                style="
                  background-color: #77442f;
                  height: 6px;
                  font-size: 0;
                  line-height: 0;
                "
              >
                &nbsp;
              </td>
            </tr>

            <!-- Logo / brand -->
            <tr>
              <td align="center" class="px" style="padding: 36px 40px 8px 40px">
                <!--
                Most email clients (Gmail, Outlook) block inline SVG.
                Export your logo as a PNG (e.g. 400x370) and host it, then set {{logo_url}}.
              -->
                <div
                  style="
                    font-family:
                      &quot;Aleo&quot;, Georgia, &quot;Times New Roman&quot;,
                      serif;
                    font-size: 22px;
                    font-weight: 700;
                    color: #77442f;
                    letter-spacing: 1px;
                    margin-top: 12px;
                  "
                >
                  ${APP_NAME}
                </div>
                <div
                  style="
                    font-family:
                      &quot;Aleo&quot;, Georgia, &quot;Times New Roman&quot;,
                      serif;
                    font-size: 12px;
                    color: #77442f;
                    opacity: 0.7;
                    letter-spacing: 3px;
                    text-transform: uppercase;
                    margin-top: 4px;
                  "
                >
                  Est. 2026
                </div>
              </td>
            </tr>

            <!-- Divider -->
            <tr>
              <td class="px" style="padding: 24px 40px 0 40px">
                <div
                  style="
                    border-top: 1px solid #e5d7c5;
                    font-size: 0;
                    line-height: 0;
                  "
                >
                  &nbsp;
                </div>
              </td>
            </tr>

            <!-- Heading + intro -->
            <tr>
              <td align="center" class="px" style="padding: 28px 40px 8px 40px">
                <h1
                  style="
                    margin: 0;
                    font-family:
                      &quot;Aleo&quot;, Georgia, &quot;Times New Roman&quot;,
                      serif;
                    font-size: 24px;
                    font-weight: 700;
                    color: #77442f;
                  "
                >
                  Verify your identity
                </h1>
                <p
                  style="
                    margin: 16px 0 0 0;
                    font-family:
                      &quot;Aleo&quot;, Georgia, &quot;Times New Roman&quot;,
                      serif;
                    font-size: 15px;
                    line-height: 24px;
                    color: #4a3a30;
                  "
                >
                  Hi ${name},<br />
                  Use the one-time code below to continue. It is valid for
                  <strong>{{expiry_minutes}} minutes</strong>.
                </p>
              </td>
            </tr>

            <!-- OTP box -->
            <tr>
              <td align="center" class="px" style="padding: 24px 40px">
                <table
                  role="presentation"
                  cellpadding="0"
                  cellspacing="0"
                  style="
                    background-color: #e5d7c5;
                    border: 2px dashed #77442f;
                    border-radius: 10px;
                  "
                >
                  <tr>
                    <td
                      align="center"
                      class="otp"
                      style="
                        padding: 18px 36px;
                        font-family:
                          &quot;Aleo&quot;, Georgia,
                          &quot;Times New Roman&quot;, serif;
                        font-size: 38px;
                        font-weight: 700;
                        letter-spacing: 12px;
                        color: #77442f;
                      "
                    >
                    ${otp}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Security note -->
            <tr>
              <td align="center" class="px" style="padding: 0 40px 36px 40px">
                <p
                  style="
                    margin: 0;
                    font-family:
                      &quot;Aleo&quot;, Georgia, &quot;Times New Roman&quot;,
                      serif;
                    font-size: 13px;
                    line-height: 21px;
                    color: #6b5a4e;
                  "
                >
                  For your security, never share this code with anyone. Maple
                  House will never ask for it by phone, chat or email.<br />
                  If you didn't request this, you can safely ignore this email.
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td
                align="center"
                class="px"
                style="background-color: #77442f; padding: 24px 40px"
              >
                <div
                  style="
                    font-family:
                      &quot;Aleo&quot;, Georgia, &quot;Times New Roman&quot;,
                      serif;
                    font-size: 13px;
                    font-weight: 600;
                    color: #e5d7c5;
                    letter-spacing: 1px;
                  "
                >
                  ${APP_NAME} &middot; Est. 2026
                </div>
                <div
                  style="
                    font-family:
                      &quot;Aleo&quot;, Georgia, &quot;Times New Roman&quot;,
                      serif;
                    font-size: 11px;
                    line-height: 18px;
                    color: #e5d7c5;
                    opacity: 0.75;
                    margin-top: 8px;
                  "
                >
                  This is an automated message, please do not reply.<br />
                  &copy; ${YEAR_EST} ${APP_NAME}. All rights reserved.
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`

}