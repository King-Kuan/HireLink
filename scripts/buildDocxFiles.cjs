const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, BorderStyle, WidthType, AlignmentType, ShadingType, Header, Footer, PageNumber } = require('docx');
const fs = require('fs');
const path = require('path');

// Primary Brand Colors for HireLink / The Palace Tech House
const COLOR_PRIMARY = '09142E'; // Deep Navy
const COLOR_ACCENT = '10B981';  // Emerald Green
const COLOR_SECONDARY = '4338CA'; // Indigo
const COLOR_MUTED = '64748B';    // Slate Gray
const COLOR_BG_LIGHT = 'F8FAFC'; // Light background
const COLOR_BORDER = 'CBD5E1';   // Border gray

function createHeader(title) {
  return new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({
            text: title,
            font: 'Arial',
            size: 18,
            color: COLOR_MUTED,
            italics: true,
          }),
        ],
      }),
    ],
  });
}

function createFooter() {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.SPACE_BETWEEN,
        children: [
          new TextRun({
            text: 'HireLink | The Palace Tech House — Confidential',
            font: 'Arial',
            size: 18,
            color: COLOR_MUTED,
          }),
          new TextRun({
            text: '      Page ',
            font: 'Arial',
            size: 18,
            color: COLOR_MUTED,
          }),
          new TextRun({
            children: [PageNumber.CURRENT],
            font: 'Arial',
            size: 18,
            color: COLOR_MUTED,
            bold: true,
          }),
          new TextRun({
            text: ' of ',
            font: 'Arial',
            size: 18,
            color: COLOR_MUTED,
          }),
          new TextRun({
            children: [PageNumber.TOTAL_PAGES],
            font: 'Arial',
            size: 18,
            color: COLOR_MUTED,
            bold: true,
          }),
        ],
      }),
    ],
  });
}

function makeTitle(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 200, after: 200 },
    children: [
      new TextRun({
        text,
        font: 'Arial',
        size: 44,
        bold: true,
        color: COLOR_PRIMARY,
      }),
    ],
  });
}

function makeSubtitle(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 300 },
    children: [
      new TextRun({
        text,
        font: 'Arial',
        size: 24,
        bold: true,
        color: COLOR_SECONDARY,
      }),
    ],
  });
}

function makeHeading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 140 },
    children: [
      new TextRun({
        text,
        font: 'Arial',
        size: 30,
        bold: true,
        color: COLOR_PRIMARY,
      }),
    ],
  });
}

function makeHeading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 100 },
    children: [
      new TextRun({
        text,
        font: 'Arial',
        size: 24,
        bold: true,
        color: COLOR_SECONDARY,
      }),
    ],
  });
}

function makeParagraph(text, options = {}) {
  return new Paragraph({
    spacing: { before: 60, after: 120, line: 276 },
    alignment: options.alignment || AlignmentType.LEFT,
    children: [
      new TextRun({
        text,
        font: 'Arial',
        size: 21,
        color: options.color || '1E293B',
        bold: options.bold || false,
        italics: options.italics || false,
      }),
    ],
  });
}

function makeBullet(boldText, normalText) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 40, after: 60, line: 260 },
    children: [
      new TextRun({
        text: boldText + ' ',
        font: 'Arial',
        size: 21,
        bold: true,
        color: COLOR_PRIMARY,
      }),
      new TextRun({
        text: normalText,
        font: 'Arial',
        size: 21,
        color: '334155',
      }),
    ],
  });
}

function makeCallout(text, label = 'NOTE') {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: 'EEF2FF', type: ShadingType.CLEAR },
            margins: { top: 160, bottom: 160, left: 240, right: 240 },
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
              bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
              right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
              left: { style: BorderStyle.SINGLE, size: 24, color: COLOR_SECONDARY },
            },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 60 },
                children: [
                  new TextRun({
                    text: `📌 ${label}: `,
                    font: 'Arial',
                    size: 20,
                    bold: true,
                    color: COLOR_SECONDARY,
                  }),
                  new TextRun({
                    text,
                    font: 'Arial',
                    size: 20,
                    color: '1E293B',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function makeStyledTable(headers, rowsData) {
  const headerRow = new TableRow({
    children: headers.map(headerText => (
      new TableCell({
        shading: { fill: COLOR_PRIMARY, type: ShadingType.CLEAR },
        margins: { top: 120, bottom: 120, left: 160, right: 160 },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: headerText,
                font: 'Arial',
                size: 20,
                bold: true,
                color: 'FFFFFF',
              }),
            ],
          }),
        ],
      })
    )),
  });

  const bodyRows = rowsData.map((row, rIndex) => (
    new TableRow({
      children: row.map((cellText, cIndex) => (
        new TableCell({
          shading: { fill: rIndex % 2 === 0 ? 'F8FAFC' : 'FFFFFF', type: ShadingType.CLEAR },
          margins: { top: 100, bottom: 100, left: 140, right: 140 },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
            left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
            right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
          },
          children: [
            new Paragraph({
              alignment: cIndex === 0 ? AlignmentType.LEFT : AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: cellText,
                  font: 'Arial',
                  size: 19,
                  color: '1E293B',
                  bold: cIndex === 0,
                }),
              ],
            }),
          ],
        })
      )),
    })
  ));

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...bodyRows],
  });
}

// -------------------------------------------------------------
// 1. GENERATE MTN MOMO API INTEGRATION PROPOSAL (.DOCX)
// -------------------------------------------------------------
async function generateMomoProposalDocx() {
  const doc = new Document({
    sections: [
      {
        headers: { default: createHeader('MTN MoMo Open API Integration Proposal — HireLink') },
        footers: { default: createFooter() },
        children: [
          makeTitle('HIRELINK RECRUITMENT & EXAMINATION PLATFORM'),
          makeSubtitle('Official Technical Proposal & Application for MTN Mobile Money (MoMo) Open API Integration'),
          
          makeCallout(
            'This formal application specifies the architectural purpose, transaction mechanics, compliance standards, and projected volume for integrating the MTN MoMo Collections & Open API services into the HireLink Digital Recruitment Ecosystem.',
            'EXECUTIVE SUBMISSION'
          ),

          makeHeading1('1. Executive Summary & Company Profile'),
          makeParagraph(
            'The Palace Tech House is an accredited Rwandan technology innovation enterprise specializing in automated talent verification, secure psychometric evaluation, and cloud-native digital infrastructure. Our flagship enterprise platform, HireLink, is an end-to-end recruitment, automated examination, and anti-fraud candidate assessment portal engineered specifically for private corporations, financial institutions, academic bodies, and non-governmental organizations (NGOs) operating in the Republic of Rwanda and the East African Community.'
          ),
          makeParagraph(
            'To enable seamless, frictionless, and automated financial settlements for our nationwide user base, The Palace Tech House requests official accreditation and production access to the MTN MoMo Open API (Collections & Push USSD Services).'
          ),

          makeHeading1('2. System Purpose: The Private-Sector Alternative to MIFOTRA'),
          makeParagraph(
            'In the public sector, the Ministry of Public Service and Labour (MIFOTRA) e-Recruitment system revolutionized civil service employment through standardized digital applications and centralized examinations. However, Rwanda’s vast and burgeoning private sector (comprising commercial banks, telecom companies, private universities, hospitals, manufacturing conglomerates, IT startups, and international development agencies) has lacked a unified, anti-fraud digital recruitment and testing standard.'
          ),
          makeParagraph(
            'HireLink bridges this critical institutional void as the private sector’s modern digital counterpart to MIFOTRA by providing:'
          ),
          makeBullet('Standardized Digital Vacancy Management:', 'Private institutions publish vetted corporate vacancies with structured competency criteria and customized candidate screening requirements.'),
          makeBullet('AI-Assisted & Proctored Examination Suite:', 'End-to-end online candidate testing equipped with continuous audio-visual, browser-tab, and multi-face anti-cheating telemetry.'),
          makeBullet('Merit-Based Verified Dossiers:', 'Comprehensive candidate scorecards, psychometric assessments, verified certificates, and automated shortlists delivered directly to hiring executives.'),
          makeBullet('Complete Anti-Corruption Governance:', 'Elimination of manual recruitment bias, favoritism, and credential manipulation across private enterprise hiring.'),

          makeHeading1('3. MTN MoMo API Integration Architecture & Monetization Structure'),
          makeParagraph(
            'The integration of MTN Mobile Money is fundamental to HireLink’s zero-friction user journey, enabling instant micro-transaction settlements directly through Rwanda’s dominant digital payments network (*182# / MoMo App).'
          ),
          makeParagraph(
            'The platform employs a transparent, highly accessible micro-fee model designed to maintain platform sustainability, guarantee robust server infrastructure, and eliminate invalid application spam:'
          ),

          makeStyledTable(
            ['Fee Classification', 'Tariff Rate (RWF)', 'Billing Frequency', 'Payer Demographic', 'Settlement Flow'],
            [
              ['Candidate Annual Access & Verification Pass', '1,000 RWF', 'Per Candidate / Year', 'Job Seekers & Applicants', 'Automated MTN MoMo Collections API (USSD Push)'],
              ['Institutional Vacancy Publication & Processing', '10,000 RWF', 'Per Vacancy Posted', 'Private Companies & Employers', 'Instant MoMo Corporate Collections & Reconciled Invoice'],
              ['Enterprise Account Verification & Setup', 'Tiered / Standard', 'One-time on onboarding', 'Registered Institutions', 'Direct MoMo Merchant Collection & Bank Settlement'],
            ]
          ),

          makeParagraph(
            'By charging a negligible annual fee of 1,000 RWF to job applicants, HireLink ensures serious candidate intent while granting them full-year access to verified private-sector job postings, proctored mock assessments, and verified talent dossiers. Charging 10,000 RWF per corporate vacancy provides private employers with automated candidate shortlisting, anti-cheat test administration, and candidate ranking without expensive manual recruitment overhead.'
          ),

          makeHeading1('4. Technical Integration Specifications & Webhook Workflow'),
          makeParagraph(
            'HireLink’s backend architecture incorporates a secure, idempotent payment microservice designed specifically for the MTN MoMo API v1.0 / v2.0 Collections Gateway:'
          ),
          makeBullet('Initiation (USSD Push):', 'When a candidate confirms their annual pass or an employer posts a vacancy, HireLink dispatches a secure POST /collection/v1_0/requesttopay payload containing the unique X-Reference-Id (UUID v4), payer MSISDN (+25078/79), exact amount in RWF, and structured transaction metadata.'),
          makeBullet('User Authorization:', 'The applicant or employer receives an instant MTN MoMo PIN prompt on their handset and authorizes the payment.'),
          makeBullet('Asynchronous Webhook Callback:', 'MTN’s API notifies HireLink’s webhook listener (/api/momo/callback) with cryptographic signature validation. Upon confirmation of the SUCCESSFUL status, the candidate account or job posting is unlocked in real time.'),
          makeBullet('Idempotency & Re-query Engine:', 'Automatic background reconciliation checks (GET /collection/v1_0/requesttopay/{referenceId}) guarantee zero duplicate charges and immediate status recovery during network fluctuations.'),

          makeHeading1('5. Projected Transaction Volumes for MTN Rwanda'),
          makeParagraph(
            'Given HireLink’s strategic positioning across Rwanda’s university graduates, technical colleges, and private corporate networks, the platform will drive high-frequency, sticky micro-transaction volume through MTN MoMo:'
          ),

          makeStyledTable(
            ['Operational Horizon', 'Active Job Seekers (1,000 RWF/yr)', 'Private Vacancies (10,000 RWF/post)', 'Total Monthly MoMo Volume (RWF)', 'Annual MoMo Processing Volume (RWF)'],
            [
              ['Month 1 - 3 (Pilot Phase)', '15,000 candidates', '250 vacancies', '5,800,000 RWF', '17,500,000 RWF'],
              ['Month 4 - 6 (Scale Phase)', '45,000 candidates', '800 vacancies', '17,500,000 RWF', '53,000,000 RWF'],
              ['Year 1 Full Execution', '120,000 candidates', '3,500 vacancies', '30,000,000 RWF', '155,000,000 RWF'],
              ['Year 2 EAC Expansion', '350,000 candidates', '12,000 vacancies', '85,000,000 RWF', '470,000,000 RWF'],
            ]
          ),

          makeHeading1('6. Legal, Security & Regulatory Compliance'),
          makeParagraph(
            'The Palace Tech House and HireLink operate with strict adherence to the regulatory guidelines established by the Government of Rwanda and the National Bank of Rwanda (BNR):'
          ),
          makeBullet('Data Privacy Protection:', 'Fully compliant with Rwanda Law Nº 058/2021 relating to the Protection of Personal Data and Privacy overseen by the National Cyber Security Authority (NCSA). All candidate identifiable information and payment logs are encrypted using AES-256 at rest and TLS 1.3 in transit.'),
          makeBullet('Anti-Money Laundering (AML/CFT):', 'Strict limits and traceability on all incoming payments. No anonymous transactions; every transaction is mapped to a verified Rwandan National ID (NID) and MTN SIM identity.'),
          makeBullet('Audit Trails & Reporting:', 'Comprehensive financial ledgers and exportable reconciliation reports accessible for tax (RRA) compliance and institutional reporting.'),

          makeHeading1('7. Required MTN MoMo API Products & Production Checklist'),
          makeParagraph(
            'We respectfully request the MTN Fintech / Business Integration Team to provision:'
          ),
          makeBullet('1. Collections API Access:', 'Primary product for collecting candidate annual passes (1,000 RWF) and vacancy posting fees (10,000 RWF).'),
          makeBullet('2. Production API User & Key:', 'X-Reference-Id and API Secret for live URL https://proxy.momoapi.mtn.com.'),
          makeBullet('3. Primary Target Environment:', 'Production environment configured for Currency: RWF and Country Code: 250.'),
          makeBullet('4. Dedicated Corporate Merchant Wallet / MSISDN:', 'Mapped to The Palace Tech House business account for automated fund consolidation.'),

          makeHeading1('8. Institutional Sign-Off & Contact Details'),
          makeParagraph('For technical inquiries, compliance audits, or contractual finalization, please contact:'),
          makeBullet('Organization:', 'The Palace Tech House (HireLink Recruitment Technologies)'),
          makeBullet('Platform Web Address:', 'https://hirelink.rw (Live Portal)'),
          makeBullet('Official Email:', 'info@thepalacetechhouse.com / fridomiamovement@gmail.com'),
          makeBullet('Headquarters:', 'Kigali, Rwanda'),
          makeBullet('Authorized Representative:', 'Directorate of Technology & Systems Architecture'),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const outputPath = path.join(__dirname, '../docs/MTN_MoMo_API_Integration_Proposal_HireLink.docx');
  fs.writeFileSync(outputPath, buffer);
  console.log('Generated:', outputPath, buffer.length, 'bytes');
}

// -------------------------------------------------------------
// 2. GENERATE INVESTOR PITCH DECK & MEMORANDUM (.DOCX)
// -------------------------------------------------------------
async function generateInvestorMemorandumDocx() {
  const doc = new Document({
    sections: [
      {
        headers: { default: createHeader('HireLink — Investment Memorandum & Growth Pitch') },
        footers: { default: createFooter() },
        children: [
          makeTitle('HIRELINK: THE TALENT INFRASTRUCTURE OF EAST AFRICA'),
          makeSubtitle('Series Seed / Angel Investment Memorandum & Executive Growth Pitch'),
          
          makeCallout(
            'HireLink is building the sovereign digital recruitment, credential verification, and AI-proctored examination ecosystem for the private sector across Rwanda and the East African Community. A modern, automated, high-margin SaaS & transaction engine.',
            'INVESTMENT OPPORTUNITY'
          ),

          makeHeading1('1. Executive Summary'),
          makeParagraph(
            'HireLink (developed by The Palace Tech House) is a high-growth HR-Tech and assessment infrastructure platform solving the multi-million dollar inefficiencies of talent recruitment in Africa’s emerging markets. While government civil service recruitment in Rwanda was digitized through MIFOTRA, the 90%+ private economy has remained crippled by manual CV screening, examination cheating, credential forgery, and opaque hiring practices.'
          ),
          makeParagraph(
            'HireLink provides an integrated digital ecosystem: from vacancy publication and automated candidate screening to AI & live proctored examinations and verified talent dossiers. Backed by automated Mobile Money micro-payments (MTN MoMo), HireLink achieves immediate profitability, viral candidate adoption, and enterprise client lock-in.'
          ),

          makeHeading1('2. The Market Opportunity: Why Now?'),
          makeBullet('The African Youth Demographic Surge:', 'Africa is home to the world’s youngest, fastest-growing workforce. Over 200,000 tertiary graduates enter the job market annually in Rwanda and neighboring EAC countries, seeking verified private sector opportunities.'),
          makeBullet('Private Sector Digital Transformation:', 'Private banks, insurance firms, telecom operators, hospitals, private schools, and NGOs are spending thousands of dollars per vacancy on manual recruitment agencies with zero guarantee of candidate authenticity.'),
          makeBullet('The Remote & Proctored Examination Imperative:', 'Post-pandemic remote work and hybrid education necessitate secure, tamper-proof testing systems with biometric verification and anti-cheating browser telemetry.'),
          makeBullet('Mobile Money ubiquity:', 'With 90%+ adult mobile money adoption in Rwanda and East Africa, frictionless micro-transactions enable instant monetization without credit card dependency.'),

          makeHeading1('3. The Solution: HireLink Enterprise Ecosystem'),
          makeParagraph(
            'HireLink combines five proprietary pillars into a unified, high-availability platform:'
          ),
          makeStyledTable(
            ['System Pillar', 'Key Capabilities', 'Competitive Advantage'],
            [
              ['Institutional Vacancy Portal', 'Role-based vacancy authoring, custom weighting, automated eligibility filters.', '10x faster job publishing than traditional job boards.'],
              ['AI & Live Anti-Cheat Proctor', 'Audio/visual monitoring, tab-switch detection, multi-face alerts, automated anomaly logging.', 'Eliminates examination fraud for remote testing.'],
              ['Verified Talent Dossiers', 'Standardized scoring, psychometric profiles, verified credentials, rank badges.', 'Provides hiring managers instant, data-backed decisions.'],
              ['Multi-Role Governance', 'Director, Coordinator, Examiner, Recruiter, and Candidate dedicated portals.', 'Institutional-grade compliance and transparency.'],
              ['Automated MoMo Billing Engine', 'Instant USSD Push candidate & employer checkout (1,000 RWF / 10,000 RWF).', 'Zero invoicing friction, immediate cash collection.'],
            ]
          ),

          makeHeading1('4. Business & Monetization Model (Recurring High-Margin Engine)'),
          makeParagraph(
            'HireLink operates a diversified, high-volume hybrid monetization model:'
          ),
          makeBullet('1. Candidate Talent Pass (B2C Micro-Subscription):', '1,000 RWF (~$0.75 USD) per candidate per year. Gives job seekers full access to private job applications, proctored mock assessments, skill verification, and verified shareable dossiers. Low barrier to entry yields massive volume.'),
          makeBullet('2. Employer Vacancy Listing Fee (B2B Transactional):', '10,000 RWF (~$7.50 USD) per vacancy posting. Unlocks candidate matching, automated applicant filtering, and shortlisting dashboards.'),
          makeBullet('3. Institutional Account Activation & Onboarding:', 'Tiered enterprise verification and onboarding fees for companies, universities, and staffing agencies establishing certified hiring accounts.'),
          makeBullet('4. Enterprise SaaS & Custom Assessment Licensing:', 'Annual subscriptions for high-volume corporate recruiters requiring bespoke proctoring algorithms, dedicated exam coordinators, and API integrations with internal HRMS.'),

          makeHeading1('5. Financial Projections & Unit Economics'),
          makeParagraph(
            'Driven by high gross margins (85%+ software margins) and low customer acquisition costs (CAC) via university partnerships and organic job seeker referrals:'
          ),

          makeStyledTable(
            ['Metric / Year', 'Year 1 (Rwanda Focus)', 'Year 2 (EAC Expansion)', 'Year 3 (Pan-African Scale)'],
            [
              ['Active Subscribed Candidates', '120,000', '450,000', '1,500,000'],
              ['Vacancies Administered', '4,000', '18,000', '65,000'],
              ['Candidate Revenue (RWF)', '120,000,000 RWF', '450,000,000 RWF', '1,500,000,000 RWF'],
              ['Employer Listing Revenue (RWF)', '40,000,000 RWF', '180,000,000 RWF', '650,000,000 RWF'],
              ['Enterprise SaaS & Add-ons (RWF)', '35,000,000 RWF', '150,000,000 RWF', '550,000,000 RWF'],
              ['Total Annual Gross Revenue', '195,000,000 RWF (~$145K USD)', '780,000,000 RWF (~$580K USD)', '2,700,000,000 RWF (~$2.0M USD)'],
              ['Gross Profit Margin', '82%', '86%', '89%'],
              ['EBITDA Margin', '38%', '48%', '56%'],
            ]
          ),

          makeHeading1('6. Competitive Advantage & Strategic Moats'),
          makeBullet('Proprietary Anti-Cheat Telemetry:', 'Unlike generic job boards (which only collect PDFs), HireLink assesses real cognitive ability and technical skills live under AI proctoring.'),
          makeBullet('Private Sector Sovereign Position:', 'MIFOTRA strictly serves the public sector. HireLink is the undisputed private-sector ecosystem champion in Rwanda.'),
          makeBullet('Network Effects & Verified Talent Pool:', 'As more candidates complete proctored exams, the verified candidate database becomes an indispensable hiring asset that competing platforms cannot replicate.'),
          makeBullet('Embedded Mobile Payments:', 'Instant localized checkout via MTN MoMo and Airtel Money removes payment barriers for 99% of Rwandan job seekers.'),

          makeHeading1('7. Go-To-Market & Growth Strategy'),
          makeBullet('Phase 1 — University & Graduate Alliances:', 'Partner with Rwanda’s leading public and private universities (University of Rwanda, ALU, Kepler, Mount Kigali University, AUCA) to onboard graduating cohorts directly into verified talent pools.'),
          makeBullet('Phase 2 — Private Sector Federation (PSF) Partnerships:', 'Sign corporate recruitment framework agreements with banking, telecom, manufacturing, and tech industry chambers.'),
          makeBullet('Phase 3 — Regional EAC Rollout:', 'Expand into Kenya, Uganda, and Tanzania leveraging existing regional telecom and enterprise HR networks.'),

          makeHeading1('8. Investment Ask & Use of Funds'),
          makeParagraph(
            'The Palace Tech House is seeking Seed Growth Capital to accelerate platform scale, expand enterprise sales, and establish HireLink as the pan-African talent benchmark.'
          ),
          makeStyledTable(
            ['Budget Allocation', 'Percentage', 'Strategic Focus Areas'],
            [
              ['Engineering & AI Development', '40%', 'Advanced AI proctoring, mobile app optimization, enterprise API integrations.'],
              ['B2B Sales & Enterprise Partnerships', '30%', 'Corporate sales teams targeting banks, NGOs, and multinational employers.'],
              ['Regional Market Expansion', '20%', 'Licensing, regulatory filings, and market entry in Kenya and Uganda.'],
              ['Working Capital & Security Audits', '10%', 'Continuous SOC2/NCSA data protection compliance, server infrastructure scaling.'],
            ]
          ),

          makeHeading1('9. Contact & Investment Syndicate Inquiries'),
          makeParagraph(
            'We invite visionary institutional investors, angel syndicates, and strategic corporate partners to join us in powering Africa’s digital talent transformation.'
          ),
          makeBullet('Company:', 'The Palace Tech House (HireLink Platform)'),
          makeBullet('Investment Office:', 'investors@thepalacetechhouse.com / fridomiamovement@gmail.com'),
          makeBullet('Headquarters:', 'Kigali Innovation Hub, Rwanda'),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const outputPath = path.join(__dirname, '../docs/HireLink_Investment_Memorandum_and_Pitch.docx');
  fs.writeFileSync(outputPath, buffer);
  console.log('Generated:', outputPath, buffer.length, 'bytes');
}

async function run() {
  await generateMomoProposalDocx();
  await generateInvestorMemorandumDocx();
  console.log('All DOCX documents built successfully!');
}

run().catch(err => {
  console.error('Error generating DOCX files:', err);
  process.exit(1);
});
