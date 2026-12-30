import { Fragment, ReactNode } from "react";

export type PolicyKey = "terms" | "privacy" | "cookies";

type PolicyEntry = {
  title: string;
  content: string;
};

const termsContent = `WiiZ Platform | Terms and Conditions - WiiZ 2.5 (GA) 
Last Updated: 30 Sep 2026


1. Agreement and Definitions
These Terms govern use of the commercially available WiiZ Platform operated by Estrel AI Ltd (DIFC, Dubai, UAE). “Platform” includes WiiZ for Developer, WiiZ for Business (WBS), WiiZ for Enterprise (WES), supported releases, APIs, orchestration, Intent Studio, EvalOps, guardrails, integrations and related services. “Customer” means the subscribing individual or organisation; “Authorised User” means a person permitted by Customer; “Order Form” means an accepted subscription, proposal or executed commercial schedule; “Customer Content” means information submitted or generated through Customer’s use of the Platform. A signed agreement or Order Form prevails over conflicting general Terms to the extent expressly stated.
2. Commercial Availability and Change Management
WiiZ is offered as a commercially available service rather than a Beta programme. Estrel AI may maintain, improve, patch and evolve the Platform. We will use reasonable efforts to give advance notice of material changes that substantially reduce contracted core functionality, except where urgent security, legal or operational changes are necessary. Preview or experimental features, if separately labelled, may be subject to supplemental terms; they do not change the GA status of the core Platform.
3. Eligibility and Account Administration
Users must have legal capacity and, where acting for an organisation, authority to bind that organisation. Customers are responsible for authorised-user provisioning, appropriate permissions, credential protection, lawful usage and activity under their accounts, except to the extent caused by Estrel AI’s breach of its obligations.
4. Plans, Deployment and Entitlements
WiiZ for Developer is a shared SaaS offering intended for developers; WiiZ for Business is organisational SaaS; WiiZ for Enterprise supports customer-hosted, private or on-premises deployment subject to contract. Plan-specific features, permitted users, compute, storage, vector database, environments, retention, service windows and limits are those stated in the Order Form or published plan schedule. Historical allocations in the Beta terms (Developer: 5 GB files, 2 GB vector database, 120-second Python execution; WBS: 25 GB files, 15 GB vector database; 90-day EvalOps/audit logs) are not automatically represented as current GA entitlements and require product confirmation before publication.
5. Fees, Billing and Resource Usage
Subscription fees, billing cycle, taxes, renewal, payment terms and any additional consumption charges are set out in the applicable Order Form or published checkout terms. WiiZ Credits are not the default commercial billing unit. Model usage, tokens, infrastructure, storage, API calls or other metered resources may be subject to documented limits or separately agreed charges. Any overage or new charge requires the disclosure and authorisation specified in the applicable agreement. Price changes to an active committed term require contractual authority and applicable notice; non-payment may result in suspension following notice and an opportunity to cure where commercially and legally appropriate.
6. Service Levels and Support
6.1 Support Scope. Estrel AI provides incident intake, triage, troubleshooting and platform-level remediation for supported WiiZ functionality, subject to the subscribed plan, agreed support hours, and the applicable Order Form or support schedule. Professional services, new integrations, custom development, workflow redesign and strategic advisory are not included unless expressly contracted.
6.2 Incident Classification and Initial Response Targets. P1 Critical: platform unavailable or material production interruption — initial response within 1 hour; target workaround 4–8 hours. P2 High: significant degradation affecting important workflows — initial response within 4 hours; target resolution 1 business day. P3 Medium: limited-impact functional issue — initial response within 1 business day; target resolution 3–5 business days. P4 Low / service request: informational, minor or enhancement request — initial response within 2 business days; scheduling by agreement. These are historical baseline targets carried forward for review; the signed support schedule must confirm coverage hours, time zone, exclusions and whether targets are binding.
6.3 Support Tiers. Tier 1 addresses incident intake, execution errors, tool failures and dashboard or operational issues. Tier 2 addresses platform configuration, orchestration performance, supported model-serving and integration troubleshooting. Tier 3 covers specialist architectural escalation and product defects; strategic design, new nodes, governance workshops and roadmap advisory require separate agreement unless included in the Order Form.
6.4 Availability and Maintenance. Any uptime percentage, measurement window, maintenance exclusion, service-credit remedy, disaster-recovery objective or resolution guarantee applies only if stated in an executed SLA. Estrel AI may perform scheduled maintenance with reasonable advance notice where practicable and emergency maintenance when necessary for security or service integrity.
6.5 Customer-Hosted and Third-Party Dependencies. For customer-managed or on-premises deployments, the customer is responsible for its infrastructure, networking, operating systems, backups, disaster recovery and third-party services unless otherwise agreed. Estrel AI remains responsible for its expressly contracted software support obligations and reasonable incident coordination. Third-party dependency does not automatically exclude obligations arising from Estrel AI’s own acts or omissions.
6.6 Reporting and Escalation. Customers should report incidents through the designated support channel with severity, impact, affected tenancy, reproduction steps and relevant logs, excluding unnecessary secrets or personal data. Estrel AI may reclassify severity reasonably based on verified impact and will communicate material status changes through the agreed support channel.
7. Responsibility for Third-Party and Customer Systems
The Platform may rely on cloud, model, networking, API and customer-selected providers. Estrel AI is responsible for its contracted services and reasonable coordination of incidents, but does not control customer-managed infrastructure or independent third-party systems. Customers are responsible for hosting, networking, backups, hardening and availability of their WES environments unless a written managed-services agreement assigns those tasks to Estrel AI. Third-party dependency does not automatically relieve Estrel AI of its own contractual or non-excludable legal duties.
8. Acceptable Use
Customers and users must not violate law; compromise security; introduce malicious code; bypass access, billing or rate limits; reverse engineer except as law permits; conduct unauthorised testing; infringe others’ rights; or use the Platform for deceptive or harmful conduct. Customers are responsible for configuring appropriate approvals and reviewing consequential automated actions.
9. Customer Content, Ownership and Data Processing
Customer retains its rights in Customer Content. Customer grants Estrel AI a limited right to host, process, transmit and display that content solely to deliver the contracted service, provide support as authorised, protect security and comply with law. Estrel AI retains rights in its pre-existing platform, software, methods and improvements, excluding Customer Content. Personal data is handled under the Privacy Policy and applicable DPA. Data export and deletion at expiry or termination follow the agreed offboarding schedule.
10. AI Output and Human Oversight
AI-generated outputs can be inaccurate, incomplete, biased or outdated. Customer must evaluate fitness for its intended use, validate material results and apply appropriate human review and approval before high-impact legal, medical, financial, employment, safety-critical or regulated decisions or external actions. No provision here overrides obligations Estrel AI expressly accepts under a signed statement of work or applicable law.
11. Intellectual Property and Feedback
Estrel AI and its licensors retain ownership of the WiiZ Platform, software, orchestration, EvalOps and documentation. Customer receives a limited, non-exclusive, non-transferable right to use the contracted services during the subscription term. Customer may provide feedback voluntarily; Estrel AI may use feedback to improve its products without obtaining rights to Customer Content or confidential information beyond those expressly granted.
12. Confidentiality
Each party shall protect the other’s non-public technical, commercial, security and business information using reasonable care, use it only for the agreed purpose and disclose it only to personnel and advisers with a need to know under appropriate confidentiality obligations. Exceptions apply to information already public, independently developed, lawfully received or required to be disclosed by law. Confidentiality obligations survive termination for the period specified in the agreement, and trade secrets remain protected as applicable law requires.
13. Security, Privacy and Compliance
13.1 Security Programme. Estrel AI will maintain risk-appropriate technical and organisational safeguards for WiiZ-managed services, including access management, authentication, least-privilege permissions, security logging, vulnerability handling, change controls and incident-response processes. Specific certifications or control frameworks are binding only where expressly identified in the Order Form or an incorporated security schedule.
13.2 Identity, Roles and Governance. WiiZ supports organisational administration and role-based permission structures as configured and available in the contracted deployment. Customers are responsible for approving users, assigning permissions, securing identity-provider integrations, reviewing access periodically and establishing separation of duties for sensitive actions.
13.3 Agentic AI Governance. Customers control their workflow objectives, authorised tools, data sources, permissions, approval thresholds and use of human-in-the-loop review. WiiZ governance features may include guardrails, evaluation workflows (EvalOps), execution visibility, audit records and monitoring, according to subscribed functionality. Availability of any particular safeguard must be verified against the contracted configuration; such features do not eliminate hallucinations or guarantee compliant outcomes.
13.4 AI Models and Integrations. Customers are responsible for selecting and authorising external models, connectors and data destinations where customer-configured. Applicable provider terms, data-transfer conditions and deployment-specific responsibilities shall be documented in the relevant agreement. Estrel AI will not represent that every third-party model or integration is independently certified or controlled by Estrel AI.
13.5 Security Incidents. Each party will notify the other of confirmed incidents affecting the other party’s protected information as required by applicable law and the applicable DPA or security schedule, cooperate reasonably in investigation and mitigation, and preserve relevant records consistent with legal and contractual requirements. Specific notification deadlines must be set in the DPA or signed security schedule.
13.6 Privacy, Data Handling and Retention. Personal data processing is governed by the WiiZ Privacy Policy and, where applicable, an executed Data Processing Agreement. Customer Content remains the customer’s property. Retention periods, deletion/export procedures, approved processing locations, subprocessor commitments and any regulated-data restrictions are governed by the applicable contract and data schedules.
13.7 Shared Responsibility. Estrel AI is responsible for controls within the WiiZ-managed service boundary; the customer is responsible for its business decisions, source-data lawfulness, user entitlements, customer-hosted environments and lawful use of AI outputs. Neither party is relieved of its own statutory or expressly agreed contractual duties.
13.8 Audit and Evidence. Security documentation, audit evidence and customer assurance reviews may be provided subject to reasonable confidentiality, security and commercial arrangements. No unrestricted right to inspect production systems, source code or other customers’ data is granted by these Terms.
14. Warranties and Disclaimers
Estrel AI warrants that it will provide the contracted Platform with reasonable skill and care and materially in accordance with applicable documentation during the subscription term. Customer will notify Estrel AI of material nonconformities and permit reasonable remediation. Except for express warranties and rights that cannot legally be excluded, other implied warranties are disclaimed to the extent permitted by law. AI output accuracy, uninterrupted availability and third-party service performance are not guaranteed absent express written commitments.
15. Limitation of Liability — Legal Review Required
PROPOSED NEGOTIATION BASELINE: Subject to applicable law and negotiated exceptions, each party’s aggregate liability arising under the agreement is limited to fees paid or payable for the affected services during the 12 months preceding the event giving rise to the claim. Neither party is liable for indirect or consequential loss, lost profits or lost business opportunity, except where prohibited by law. The parties should separately negotiate exclusions or higher caps for fraud, wilful misconduct, confidentiality breaches, data-protection liabilities, intellectual-property infringement, unpaid fees and indemnities. This clause is a draft commercial position, not a representation of agreed WiiZ policy; DIFC-qualified counsel must approve it before release.
16. Term, Suspension and Termination
Subscriptions commence and renew as stated in the Order Form or checkout terms. Either party may terminate for material breach not cured within the agreed notice period, or as otherwise expressly provided. Estrel AI may suspend access to address credible security threats, unlawful use or overdue undisputed fees, using reasonable notice where practicable. On termination, access ends and export, retention and deletion follow the agreed offboarding terms; accrued fees and surviving provisions remain effective.
17. Governing Law and Disputes
Unless an executed agreement provides otherwise, these Terms are governed by the laws of the Dubai International Financial Centre (DIFC), and the DIFC Courts have exclusive jurisdiction, subject to mandatory applicable law.
18. General
These Terms and the applicable Order Form, DPA and incorporated schedules form the agreement. Invalid provisions are severable. Neither party is responsible for delay due to events beyond reasonable control, subject to mitigation and notice. Assignment, notices, subcontracting and amendment rules are governed by the signed agreement or, absent one, by applicable law and written notice provisions.
19. Acceptance and Contact
By accepting an Order Form, registering an account or using the Platform where legally sufficient, Customer accepts these Terms. Estrel AI Ltd, 102, First Floor, Innovation One Building, Dubai International Financial Centre (DIFC), Dubai, United Arab Emirates. Website: https://www.wiiz.it`;

const privacyContent = `WiiZ Platform | Privacy Policy
Version WiiZ 2.5 (GA)
Last Updated: 30 September 2026

1. Introduction and Scope
Estrel AI Ltd (DIFC, Dubai, UAE) (“Estrel AI”, “we”) provides the WiiZ Platform, including WiiZ for Developer, WiiZ for Business, WiiZ for Enterprise, hub.wiiz.it, wbs.wiiz.it, wiiz.it, associated APIs, Intent Studio, orchestration, EvalOps, execution environments, integrations and support services. This Privacy Policy describes our handling of personal data relating to visitors, users, developers, customer administrators and authorised users. It should be read with the WiiZ Terms and Conditions, Cookie Policy and applicable customer agreements.
2. Applicable Law and Roles
We process personal data subject to applicable law, including DIFC Data Protection Law No. 5 of 2020 where applicable. For account, billing, website and service administration information, Estrel AI may act as a controller. For customer-provided content processed on a customer’s documented instructions, Estrel AI ordinarily acts as a processor or service provider, subject to the applicable agreement and data processing addendum (DPA). Customers remain responsible for determining lawful purposes and instructions for their own data.
3. Information We Collect
Information provided by users may include names, business contact information, organisation, job role, credentials or authentication identifiers, billing records, support communications, uploaded content, prompts, workflow configurations and EvalOps submissions. Automatically collected information may include IP address, device and browser details, session events, API metadata, workflow telemetry, performance logs, security events, approximate location and website interactions. We collect only information reasonably necessary for identified purposes.
4. Analytics, Cookies and Tracking
We may use Google Analytics, Google Tag Manager, gtag.js and operational monitoring tools, where deployed, for website analytics, diagnostics, security and service improvement. Non-essential cookies and tracking will be subject to consent or other lawful requirements where applicable. The separate Cookie Policy should identify categories, providers, retention and available controls. Analytics configurations and actual deployment must be verified before publication.
5. Sensitive and Regulated Information
Customers must not submit special-category, health, financial credentials, government-regulated or similarly restricted data unless the applicable agreement, lawful basis, authorised deployment and safeguards expressly permit it. Where authorised, such information is handled according to the applicable DPA, security schedule and customer instructions. This provision does not exclude statutory responsibilities that cannot lawfully be excluded.
6. Purposes and Lawful Bases
We use personal data to provide and secure the Platform; authenticate users; administer accounts, tenancy and subscriptions; execute requested AI workflows; support users; maintain logs and auditability; detect fraud and misuse; manage billing; improve reliability and performance; and comply with law. Applicable lawful bases may include contract, legitimate interests, legal obligation and consent, depending on the processing activity. Where we rely on legitimate interests, we assess those interests against individuals’ rights.
7. AI Processing and Model Providers
Prompts, inputs, outputs, tool calls, workflow data and telemetry may be processed by WiiZ orchestration services and configured AI model or integration providers to deliver customer-requested functions. Processing location and provider selection depend on deployment architecture and customer configuration. Customer content will not be used to train Estrel AI general-purpose models or shared with model providers for their independent training unless expressly authorised under the applicable contract and supported by the relevant provider configuration. This commitment must be operationally verified before publication.
8. Enterprise Tenancy and Access
Customer administrators may provision users, set permissions, view relevant activity and manage organisation data within the functions available to their tenancy. Customers control their authorised users and instructions; Estrel AI administers its own service operations. Access to content and logs is restricted according to role and operational necessity, subject to deployment configuration and customer agreements.
9. Sharing and Subprocessors
We do not sell personal data. We may disclose it to hosting, AI model, authentication, monitoring, analytics, payment and support providers; professional advisers; authorised affiliates; customers’ administrators; and competent authorities where lawful. We use appropriate contractual and organisational safeguards. A current subprocessor list and notification/change procedure should be published or provided under the DPA.
10. International Transfers and Data Residency
WiiZ services may involve processing in the UAE, India or other authorised regions, subject to the contracted deployment and configured providers. International transfers will use lawful transfer mechanisms and safeguards where required. Contractually agreed residency requirements take precedence over general descriptions in this Policy. Disaster recovery arrangements must be confirmed per service tier and customer agreement.
11. Retention, Export and Deletion
We retain personal data only as needed for the purposes described, contractual requirements, security, dispute handling and legal obligations. Account, support, billing, telemetry, audit and customer-content records may have different retention periods. The existing baseline for certain EvalOps and audit logs is approximately 90 days unless the applicable plan or agreement states otherwise; this is not a universal retention promise. On termination, customer data export, deletion, backups and legal holds follow the applicable agreement and documented retention schedule. Publish a verified schedule before GA launch.
12. Security and Incidents
We implement proportionate technical and organisational controls for authentication, access management, monitoring, incident response, infrastructure protection and auditability, with measures dependent on the contracted deployment. No system is risk-free. Security incidents involving personal data will be assessed and notified to customers, regulators and affected individuals where and within the timeframes required by applicable law and agreement. Specific controls and notification windows should be stated in the security schedule/DPA, not assumed here.
13. Individual Rights
Subject to applicable law, individuals may request access, correction, erasure, restriction, objection, portability or withdrawal of consent. We may verify identity and may refer requests concerning customer-controlled content to the relevant customer controller. Requests can be sent to support@wiiz.it. Individuals may also contact the relevant data protection authority where legally entitled.
14. Third-Party Integrations
Customer-selected integrations and external providers may have independent privacy practices and contractual terms. Customers should assess such services before enabling them. Estrel AI remains responsible for obligations that apply to its own processing and cannot disclaim non-excludable legal duties.
15. Children
WiiZ is intended for professional and organisational use and is not directed at persons under 18. If we become aware of unauthorised child personal data, we will assess and take appropriate steps in accordance with applicable law and customer instructions.
16. Policy Updates
We may update this Policy to reflect changes in processing, law or services. We will publish the revised version and effective date, and provide additional notice where required by law or contract. Material changes will not retrospectively override agreed customer data-processing obligations.
17. Contact
Estrel AI Ltd, 102, First Floor, Innovation One Building, Dubai International Financial Centre (DIFC), Dubai, United Arab Emirates. Website: https://www.wiiz.it`;

const cookieContent = `Cookie Policy – WiiZ

Policy Version: 2.5 (GA)
Policy Owner: Estrel AI Ltd

1. Introduction

This Cookie Policy explains how Estrel AI Ltd (“Estrel AI”, “we”, “us”, or “our”), a company incorporated in the Dubai International Financial Centre (DIFC), uses cookies, tracking technologies, and similar data collection mechanisms in connection with:

The WiiZ Platform;

WiiZ for Business (WBS);

WiiZ for Enterprise (WES);

https://hub.wiiz.it;

https://wbs.wiiz.it;

https://www.wiiz.it;

Associated websites, applications, interfaces, and related services (collectively, the “Platform”).

This Cookie Policy should be read together with the WiiZ Terms and Conditions and Privacy Policy, as well as any applicable contractual agreements between Estrel AI Ltd and its customers.

The use of cookies and similar technologies is subject to applicable data protection laws, regulatory requirements, customer deployment configurations, and user consent requirements.

2. What Are Cookies?

Cookies are small text files placed on a user's browser, device, or system when accessing a website or application.

Cookies and similar technologies may be used to:

Remember user preferences;

Maintain authenticated sessions;

Enable platform functionality;

Improve platform performance and usability;

Support security and fraud prevention;

Understand feature adoption and user interactions;

Support service reliability and operational monitoring.

Cookies may be classified as:

Session Cookies: Temporary cookies generally deleted when a browser session ends.

Persistent Cookies: Cookies retained until their specified expiry date or manual deletion.

First-Party Cookies: Cookies placed directly by the Platform.

Third-Party Cookies: Cookies placed by authorised external service providers or integrated services.

Similar technologies may include browser local storage, session storage, tracking pixels, tags, and other device-based identifiers.

3. Types of Cookies We Use

3.1 Strictly Necessary Cookies

Strictly necessary cookies enable essential Platform functionality, security, and service delivery.

These may support:

Authentication and login session management;

Identity and access management;

Session integrity;

Security and fraud prevention;

Load balancing;

Platform stability and routing;

API session continuity;

Infrastructure integrity;

Cookie consent and preference management.

These cookies do not generally require consent where exempt under applicable law.

Disabling strictly necessary cookies through browser settings may prevent certain Platform services from functioning correctly.

3.2 Functional Cookies

Functional cookies enable enhanced functionality, personalisation, and continuity of user experience.

These may support:

Language preferences;

User interface settings;

Theme and layout preferences;

User-specific display configurations;

Workflow interface preferences;

Platform usability enhancements.

Where required by applicable law, functional cookies that are not strictly necessary will be subject to user consent.

3.3 Analytics and Performance Cookies

The Platform may use analytics and performance monitoring technologies, including Google Analytics and associated technologies, to understand usage patterns and improve service delivery.

These technologies may collect information relating to:

Pages visited;

Session duration;

Feature interactions;

Navigation behaviour;

Device and browser information;

Approximate geographic region;

Platform performance metrics;

Interaction events;

Feature adoption and usage patterns.

Analytics and performance cookies may be used to:

Improve Platform usability;

Understand feature adoption;

Optimise orchestration performance;

Measure operational reliability;

Improve customer experience;

Support product development;

Identify performance and usability improvements.

Non-essential analytics cookies shall be subject to consent where required by applicable law.

3.4 Marketing and Conversion Measurement Cookies

Public-facing WiiZ websites may use marketing and conversion measurement technologies to evaluate the effectiveness of marketing activities.

These may include:

Google Ads conversion tracking;

Campaign attribution technologies;

Website conversion measurement;

Marketing engagement analytics;

Referral and campaign performance tracking.

Marketing cookies shall be subject to applicable consent requirements.

Marketing tracking within authenticated enterprise environments shall be governed by the applicable deployment configuration and contractual requirements.

4. Google Tags and Event Tracking

Where enabled, the Platform and associated websites may use technologies including:

Google Analytics;

Google Tag Manager;

Google Global Site Tag (gtag.js);

Google Ads conversion tracking;

Authorised event telemetry integrations.

These technologies may capture interaction events including:

Page visits;

Session activity;

Feature engagement;

Button clicks;

Workflow execution interaction events;

Intent Studio interaction events;

User journey analytics;

Platform performance behaviour.

Estrel AI Ltd uses these technologies, where applicable, for operational analytics, performance optimisation, product improvement, marketing effectiveness measurement, and Platform experience enhancement.

Tracking configurations shall be designed to avoid transmitting the following information to general-purpose website analytics or marketing providers:

Authentication credentials and passwords;

API keys, access tokens, and security secrets;

Payment card information;

Confidential enterprise documents;

AI prompts and responses containing confidential information;

Customer workflow payloads;

Sensitive personal data;

Regulated business information.

Estrel AI Ltd applies commercially reasonable technical and organisational measures to minimise unintended disclosure through analytics and tracking configurations.

Users remain responsible for the lawful use of the Platform and for complying with applicable data handling requirements.

5. Third-Party Cookies and Technologies

Certain authorised third-party providers integrated with the Platform may use cookies or similar technologies.

These may include:

Analytics service providers;

Google services;

Authentication and identity providers;

Infrastructure monitoring providers;

Customer support platforms;

Security and anti-abuse systems;

Embedded third-party integrations.

Third-party providers may process information in accordance with their respective privacy policies, cookie policies, contractual obligations, and applicable laws.

Estrel AI Ltd remains responsible for its applicable obligations concerning the selection, configuration, and use of third-party technologies.

Customers integrating independently selected third-party services remain responsible for assessing the privacy and cookie practices of those services.

6. Cookie Consent and Preference Management

Estrel AI Ltd shall provide appropriate cookie consent and preference management mechanisms where required by applicable law.

Users may, where applicable:

Accept all cookies;

Reject non-essential cookies;

Select individual cookie categories;

Modify previously selected preferences;

Withdraw consent at any time.

Where consent is legally required, non-essential cookies and tracking technologies shall not be activated before valid consent has been obtained.

Withdrawal of consent shall not affect the lawfulness of processing undertaken before such withdrawal.

Strictly necessary cookies may remain active where required for Platform security, authentication, or essential service delivery and where permitted by applicable law.

Consent to non-essential cookies is not a condition of accessing essential Platform services.

7. Browser and Device Controls

Most browsers and devices provide mechanisms allowing users to:

View stored cookies;

Delete cookies;

Block cookies;

Restrict third-party cookies;

Configure cookie permissions;

Manage tracking preferences.

Available settings may vary depending on the browser, operating system, and device.

Disabling certain cookies may affect:

Authentication and login persistence;

User interface preferences;

Workflow interface continuity;

Personalisation;

Certain integrated Platform features.

Browser-level controls may not manage all forms of operational telemetry or server-side processing. Such processing is addressed separately under the WiiZ Privacy Policy and applicable contractual agreements.

8. Data Collected Through Cookies

Cookies and related technologies may process information including:

IP addresses;

Device identifiers;

Browser type and version;

Operating system information;

Session identifiers;

Usage behaviour;

Platform interaction events;

Referring URLs;

Approximate geographic region;

Cookie consent preferences;

Performance and diagnostic information.

Such information may be combined with authorised operational telemetry for legitimate service delivery, security, performance monitoring, and Platform optimisation purposes.

Where cookie-related information constitutes personal data, it shall be processed in accordance with the WiiZ Privacy Policy and applicable data protection laws.

9. Cookie and Analytics Data Retention

Cookie and analytics data retention periods may vary depending on:

Cookie classification and purpose;

Cookie expiry configuration;

Browser and device settings;

Analytics provider configuration;

Security requirements;

Applicable customer agreements;

Operational and legal obligations.

Estrel AI Ltd shall retain cookie-related personal data only for as long as reasonably necessary to fulfil its intended processing purposes, subject to applicable legal and contractual requirements.

Applicable cookie names, purposes, providers, and retention periods shall be made available through the relevant cookie preference mechanism or cookie inventory, where required.

Where appropriate, analytics information may be aggregated or anonymised for statistical analysis, product improvement, and service optimisation.

10. Security and Data Governance

Estrel AI Ltd implements commercially reasonable technical and organisational measures designed to protect cookie-related information, analytics data, and operational telemetry.

These measures may include, as applicable:

Secure cookie configuration;

Authentication and session protection;

Access controls;

Encryption in transit;

Data minimisation;

Analytics configuration management;

Consent and preference management;

Security monitoring;

Incident management;

Appropriate third-party provider oversight.

Cookie and tracking technologies shall be managed in accordance with the applicable security and governance provisions of the WiiZ Terms and Conditions and Privacy Policy.

While Estrel AI Ltd applies appropriate safeguards, no technology or information system can be guaranteed to be completely secure or free from operational errors.

11. Enterprise and Sovereign Deployment Considerations

11.1 WiiZ for Business (WBS)

For SaaS-based deployments, Estrel AI Ltd manages the cookie and tracking configurations within the Platform components under its operational control.

Applicable consent, analytics, retention, and security requirements shall be governed by this Policy and relevant customer agreements.

11.2 WiiZ for Enterprise (WES)

For on-premises, self-hosted, private cloud, sovereign, and air-gapped deployments, cookie and analytics configurations may vary depending on:

Customer infrastructure;

Deployment architecture;

Network connectivity;

Customer security policies;

Data sovereignty requirements;

Regulatory obligations;

Contractually agreed configurations.

External analytics and marketing technologies shall be subject to the approved deployment configuration and applicable customer requirements.

Where required by the agreed deployment architecture, external tracking technologies may be disabled or excluded.

Customers remain responsible for cookie and tracking technologies independently introduced through customer-managed infrastructure, applications, integrations, and services.

Estrel AI Ltd remains responsible for the Platform components and services under its agreed operational control.

11.3 Operational Telemetry and Enterprise Governance

Operational telemetry, security logs, audit trails, EvalOps records, workflow execution records, and AI model usage monitoring are distinct from general-purpose website cookies and marketing tracking technologies.

Such information may be processed to support:

Platform security;

AI governance and oversight;

Workflow execution monitoring;

Auditability and traceability;

Model and token usage monitoring;

Incident investigation;

Performance and reliability monitoring;

Contractual service delivery.

These activities shall be governed by the WiiZ Terms and Conditions, Privacy Policy, applicable data protection laws, and relevant customer agreements.

Disabling non-essential website cookies does not necessarily disable essential operational monitoring, security logging, or enterprise governance mechanisms.

12. International Data Transfers

Certain authorised third-party providers, including analytics service providers, may process information outside the user's country of residence or the jurisdiction in which the Platform is accessed.

Where international transfers involve personal data, Estrel AI Ltd shall implement appropriate safeguards as required under applicable data protection laws, including the DIFC Data Protection Law No. 5 of 2020, as amended.

Such transfers shall also be subject to applicable contractual data residency, sovereignty, and customer-specific deployment requirements.

Consent to cookies does not, by itself, constitute authorisation for unrestricted international transfers of personal data.

13. Changes to This Cookie Policy

Estrel AI Ltd may update this Cookie Policy to reflect changes in:

Platform functionality;

Cookie and tracking technologies;

Analytics configurations;

Operational requirements;

Third-party service providers;

Security and governance practices;

Applicable legal and regulatory requirements.

Updated versions shall be published through the Platform or associated websites, together with the applicable version and effective date.

Where material changes require renewed consent under applicable law, users shall be provided with an appropriate opportunity to review and update their preferences.

Continued use of the Platform shall not substitute for consent where affirmative consent is legally required.

14. Contact Information

For questions, requests, or concerns relating to this Cookie Policy, users may contact:

Estrel AI Ltd
Dubai International Financial Centre (DIFC)
Dubai, United Arab Emirates

Website: https://www.wiiz.it
Platform: https://hub.wiiz.it
Email: support@wiiz.it

15. Acknowledgement

By accessing or using the Platform, users acknowledge that:

This Cookie Policy explains the use of cookies and similar technologies;

Strictly necessary cookies may be used to support essential Platform functionality and security;

Non-essential cookies and tracking technologies are subject to applicable consent requirements;

Cookie preferences may be managed or withdrawn through available preference mechanisms;

Enterprise operational telemetry and governance mechanisms are governed separately under applicable Platform policies and contractual agreements.

Users may reject non-essential cookies without being required to discontinue use of essential Platform services.

Where users access the Platform through an organisational or enterprise deployment, additional customer-specific configurations and contractual requirements may apply.

© Estrel AI Ltd. All rights reserved.`;

export const policyRegistry: Record<PolicyKey, PolicyEntry> = {
  terms: {
    title: "Terms and Conditions",
    content: termsContent,
  },
  privacy: {
    title: "Privacy Policy",
    content: privacyContent,
  },
  cookies: {
    title: "Cookie Policy",
    content: cookieContent,
  },
};

export function renderPolicyContent(content: string): ReactNode {
  return content.split("\n\n").map((paragraph, index) => {
    const trimmedParagraph = paragraph.trim();

    if (!trimmedParagraph) {
      return null;
    }

    const lines = trimmedParagraph.split("\n").filter(Boolean);
    const isHeading =
      lines.length === 1 &&
      /^(?:\d+(?:\.\d+)*\.?|Conclusion and Acceptance|Last Updated:)/.test(
        lines[0]
      );

    if (isHeading) {
      const isPrimaryHeading =
        /^\d+\./.test(lines[0]) || lines[0] === "Conclusion and Acceptance";

      return (
        <h3
          key={`${lines[0]}-${index}`}
          className={
            isPrimaryHeading
              ? "mt-7 text-xl font-semibold text-[var(--wz-navy)] md:text-2xl"
              : "mt-5 text-lg font-semibold text-[var(--wz-navy)] md:text-xl"
          }
        >
          {lines[0]}
        </h3>
      );
    }

    return (
      <div key={`paragraph-${index}`} className="space-y-0 md:space-y-2">
        {lines.map((line, lineIndex) => {
          const displayLine = line.replace(/^•\s*/, "");
          const isPointerLine =
            /^•\s*/.test(line) ||
            /;$/.test(line) ||
            /:$/.test(line) ||
            /^(?:[A-Z][A-Za-z0-9\s"()/.-]+)$/.test(line);

          if (isPointerLine) {
            return (
              <div
                key={`${index}-${lineIndex}`}
                className="flex items-start gap-2"
              >
                <span className="mt-3 md:h-2 h-1.5 md:w-2 w-1.5 flex-shrink-0 rounded-full bg-secondary" />
                <p className="text-sm md:text-base md:leading-8 text-[var(--wz-mute)]">
                  {displayLine}
                </p>
              </div>
            );
          }

          return (
            <Fragment key={`${index}-${lineIndex}`}>
              <p className="text-sm md:leading-7 text-[var(--wz-mute)] md:text-[1rem]">
                {displayLine}
              </p>
            </Fragment>
          );
        })}
      </div>
    );
  });
}
