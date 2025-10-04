// src/constants/emailTemplates.ts
export type EmailType = 'custom' | 'finance';

export type EmailTemplate = {
  id: string;
  name: string;                 // for dropdowns
  subjectTemplate: string;
  bodyTemplate: string;
  requiredFields?: string[];    // e.g., ['finance']
};

export const emailTemplates: Record<EmailType, EmailTemplate[]> = {
  custom: [
    {
      id: 'somcab_initial',
      name: 'SOMCAB Contribution – Initial Notice',
      subjectTemplate: 'SOMCAB Contribution Request – Initial Notice',
      bodyTemplate:
`Assalamu Alaikum [Name],
The London Taxi Association (SOMCAB) is requesting a contribution from all members to support a fellow member in urgent need.

- Contribution Amount: £60.00 per person (aged 18 and above)
- Purpose: SOMCAB Support Fund Contribution (collected only when required, not yearly)

Bank Details (UK Transfers):
Account Name: LTA
Sort Code: 20-41-50
Account Number: 63585018
Reference: Your Badge Number (very important for tracking)

Please make your contribution without delay. Your support ensures we remain strong and united in times of hardship.

Jazakallahu Khairan,
SOMCAB Committee`,
    },
    {
      id: 'somcab_rem1',
      name: 'SOMCAB Contribution – Reminder 1',
      subjectTemplate: 'SOMCAB Contribution – Reminder 1',
      bodyTemplate:
`Assalamu Alaikum [Name],
Our records show that you have not yet made your SOMCAB Support Fund Contribution (£60.00).

We kindly remind you to complete your payment as soon as possible. These funds are vital to support a member in urgent need and to uphold our principle of solidarity.

Bank Details:
Account Name: LTA
Sort Code: 20-41-50
Account Number: 63585018
Reference: Your Badge Number

Thank you for your cooperation and timely support.

SOMCAB Committee`,
    },
    {
      id: 'somcab_rem2',
      name: 'SOMCAB Contribution – Reminder 2',
      subjectTemplate: 'SOMCAB Contribution – Reminder 2',
      bodyTemplate:
`Assalamu Alaikum [Name],
This is a second reminder regarding your SOMCAB Contribution (£60.00), which remains outstanding.

Over 300 members have already paid – thank you to those who acted quickly. We now urge you to make your payment immediately so that the support fund can be fairly and fully managed.

Bank Details:
Account Name: LTA
Sort Code: 20-41-50
Account Number: 63585018
Reference: Your Badge Number

Please complete your payment without further delay.

SOMCAB Committee`,
    },
    {
      id: 'somcab_final',
      name: 'SOMCAB Contribution – Final Reminder',
      subjectTemplate: 'SOMCAB Contribution – Final Reminder',
      bodyTemplate:
`Assalamu Alaikum [Name],
This is the final reminder regarding your SOMCAB Contribution (£60.00).

👉 Please ensure your payment is made no later than [Deadline Date].
⚠️ Be advised: Support from SOMCAB will be automatically rejected for any member who does not contribute – no exceptions. Only those who help will be helped.

Bank Details:
Account Name: LTA
Sort Code: 20-41-50
Account Number: 63585018
Reference: Your Badge Number

We sincerely hope you act now and continue to stand with the brotherhood.

SOMCAB Committee`,
    },
    {
      id: 'support_accepted',
      name: 'Support Claim Accepted',
      subjectTemplate: 'SOMCAB – Support Claim Approved',
      bodyTemplate:
`Dear [Name],
We acknowledge receipt of your support request dated [insert date]. After review by the SOMCAB Committee, we are pleased to confirm that your claim has been accepted.

🔹 Support Granted: £[Amount]
🔹 Reason: [e.g., bereavement, medical emergency]
🔹 Payment Method: [Bank transfer / Cash handover]

We extend our heartfelt condolences/support during this difficult time and pray for ease for you and your family.

Kind regards,
SOMCAB Admin Team`,
    },
    {
      id: 'support_rejected',
      name: 'Support Claim Rejected',
      subjectTemplate: 'SOMCAB – Support Claim Decision',
      bodyTemplate:
`Dear [Name],
We acknowledge receipt of your support request dated [insert date]. After careful review by the SOMCAB Committee, we regret to inform you that your claim has been rejected for the following reason(s):

- Membership contribution not received (£60.00 due)
- Claim criteria not met (outside the agreed support policy)
- Insufficient supporting documentation

⚠️ Please note: As per SOMCAB policy, support is only granted to members who are fully compliant with contribution requirements and criteria.

If you believe this decision has been made in error, you may appeal in writing to the SOMCAB Executive Committee within 7 days of this notice.

Kind regards,
SOMCAB Admin Team`,
    },
    {
      id: 'contact_request',
      name: 'Request to Contact SOMCAB Committee',
      subjectTemplate: 'Please Contact SOMCAB Committee',
      bodyTemplate:
`Dear [Name],
We kindly request that you contact the SOMCAB Committee at your earliest convenience regarding an important matter that requires your attention.

📌 Contact Options:
- WhatsApp: [Insert SOMCAB WhatsApp Number/Group]
- Email: [Insert Committee Email]
- Phone: [Insert Contact Person + Number]

The committee looks forward to hearing from you soon.

Kind regards,
SOMCAB Admin Team`,
    },
  ],
  finance: [
    {
      id: 'somcab_payment_confirmation',
      name: 'SOMCAB Contribution – Payment Confirmation',
      subjectTemplate: 'SOMCAB Contribution – Payment Confirmation',
      bodyTemplate:
`Assalamu Alaikum [Name],
We confirm receipt of your SOMCAB Contribution (£60.00).

On behalf of the London Taxi Association (SOMCAB), we thank you for your timely support and solidarity. Your contribution has been recorded and ensures fairness to all members.

May Allah bless you and your family.

SOMCAB Committee`,
      requiredFields: ['finance'],
    },
  ],
};