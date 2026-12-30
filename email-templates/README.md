# WiiZ transactional emails

These are templates only. The website does not send email: the sign-up, one-time code, billing and contact services do, so the templates and sender addresses are changed there.

| Template | From | Subject | Attach |
|---|---|---|---|
| 01-verification-code.html | registration@wiiz.it | {{otp}} is your WiiZ verification code | None |
| 02-welcome-developer.html | registration@wiiz.it | Welcome to WiiZ, {{first_name}}: your developer account is ready | Terms and Privacy PDFs |
| 03-welcome-business.html | registration@wiiz.it | {{organisation}} is set up on WiiZ | Terms and Privacy PDFs |
| 04-purchase-confirmation.html | registration@wiiz.it | Your WiiZ subscription is active: {{plan_name}} | Terms and Privacy PDFs |
| 05-payment-not-completed.html | registration@wiiz.it | Your WiiZ purchase was not completed | None |
| 06-enquiry-received.html | support@wiiz.it | We have your message, {{first_name}} | None |

Reply-To: support@wiiz.it on every message.

## Merge fields
{{accepted_at}}, {{account_type}}, {{amount}}, {{billing_cycle}}, {{currency}}, {{email}}, {{first_name}}, {{invoice_number}}, {{last_name}}, {{login_url}}, {{organisation}}, {{otp}}, {{otp_minutes}}, {{plan_features}}, {{plan_name}}, {{pricing_url}}, {{privacy_date}}, {{purchased_at}}, {{received_at}}, {{renewal_date}}, {{subject}}, {{terms_date}}, {{username}}

Escape every value before inserting it into HTML. `plan_features` comes from the plan the person bought.

## Terms copy
Attach the version that applied to that person. The CMS page Sign-Ups and Purchases holds the exact wording for each entry. The PDFs in this folder are the versions current when this package was made; replace them whenever a policy changes.

## Before switching senders
1. Create registration@wiiz.it and support@wiiz.it and make sure someone reads support@.
2. Publish SPF, DKIM and DMARC records for wiiz.it for whatever sends the mail, or messages are likely to land in spam.
3. Change the sender in each sending service, including the billing provider's invoice emails.
4. Send one of each to a test mailbox.

## Also check
- Where the contact form service delivers enquiries (move any estrel.ai recipient).
- Run database/migrations/20261229_move_contact_emails_to_wiiz.sql on the CMS database.
