import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Plus, Printer, RotateCcw, Trash2, Upload } from 'lucide-react';
import { printHtmlContent } from '../toolHelpers.ts';

type CvTemplateId =
  | 'navy-executive'
  | 'sky-blue-medical'
  | 'classic-navy-bd'
  | 'steel-blue-timeline'
  | 'teal-modern';

interface ExperienceItem {
  id: string;
  organization: string;
  designation: string;
  duration: string;
  address: string;
  topic?: string;
}

interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  subject: string;
  board: string;
  session: string;
  result: string;
  passingYear: string;
}

interface LanguageItem {
  id: string;
  name: string;
  note: string;
  level: number; // 1..5
}

interface ReferenceItem {
  id: string;
  name: string;
  role: string;
  org: string;
  contact: string;
  email: string;
}

interface CvData {
  // Header & Contact
  fullName: string;
  tagline: string;
  phone: string;
  email: string;
  linkedin: string;
  presentAddress: string;
  permanentAddress: string;
  photoDataUrl: string;
  // Objective
  objective: string;
  // Arrays
  experiences: ExperienceItem[];
  responsibilities: string;
  educations: EducationItem[];
  // Sidebar lists
  skills: string;
  softSkills: string;
  computerSkills: string;
  interests: string;
  license: string;
  achievements: string;
  extraCurriculum: string;
  languages: LanguageItem[];
  // Personal Details
  fatherName: string;
  motherName: string;
  dob: string;
  nationality: string;
  religion: string;
  maritalStatus: string;
  gender: string;
  bloodGroup: string;
  height: string;
  weight: string;
  nid: string;
  // References & Declaration
  references: ReferenceItem[];
  declaration: string;
  signatureDate: string;
}

interface TemplateMeta {
  id: CvTemplateId;
  label: string;
  subtitle: string;
  defaultPrimary: string;
  defaultSidebarBg: string;
  pages: 1 | 2;
}

const TEMPLATES: TemplateMeta[] = [
  {
    id: 'navy-executive',
    label: '1. Navy Executive',
    subtitle: 'ডার্ক নেভি সাইডবার ও বক্স হেডার',
    defaultPrimary: '#0E223A',
    defaultSidebarBg: '#0E223A',
    pages: 1,
  },
  {
    id: 'sky-blue-medical',
    label: '2. Sky Blue (2-Page)',
    subtitle: 'টেবিল, স্টার রেটিং ও ডিক্লারেশন',
    defaultPrimary: '#3A8DCC',
    defaultSidebarBg: '#C8E8F5',
    pages: 2,
  },
  {
    id: 'classic-navy-bd',
    label: '3. Classic BD Resume',
    subtitle: 'Resume of ব্যানার ও ফুল-উইডথ',
    defaultPrimary: '#0A3161',
    defaultSidebarBg: '#FFFFFF',
    pages: 1,
  },
  {
    id: 'steel-blue-timeline',
    label: '4. Blue Timeline (2-Page)',
    subtitle: 'ব্লু সাইডবার ও টাইমলাইন ডট',
    defaultPrimary: '#3F7EC2',
    defaultSidebarBg: '#4A86C8',
    pages: 2,
  },
  {
    id: 'teal-modern',
    label: '5. Teal Modern',
    subtitle: 'টিল সাইডবার ও প্রোগ্রেস বার',
    defaultPrimary: '#0F9D9A',
    defaultSidebarBg: '#0F9D9A',
    pages: 1,
  },
];

const STORAGE_KEY = 'renesh_cv_builder_draft_v1';

const DEFAULT_CV: CvData = {
  fullName: 'MEHEDI HASAN',
  tagline: 'Assistant Officer (Commercial) | Supply Chain & Operations',
  phone: '+880 1723-563902',
  email: 'mehedi.hasan@example.com',
  linkedin: 'linkedin.com/in/mehedi-hasan',
  presentAddress: '645/5, West Kazipara, Mirpur, Dhaka-1216',
  permanentAddress: 'Vill: Sadar, Post: Rangpur Sadar, Dist: Rangpur',
  photoDataUrl: '',
  objective:
    'To pursue a challenging career in a reputed organization where I can contribute using my academic knowledge, technical expertise, and dedication while continuing to grow professionally.',
  experiences: [
    {
      id: 'exp-1',
      organization: 'HOPLUN Apparel Ltd.',
      designation: 'Assistant Officer (Commercial)',
      duration: '3 Years 4 Months',
      address: 'ST Tower, Tongi, Gazipur, Dhaka',
      topic: 'Export Operations, Commercial Banking & Documentation',
    },
    {
      id: 'exp-2',
      organization: 'Renesa Computer Academy',
      designation: 'Computer Operator',
      duration: '2018 – 2021',
      address: 'Paglapir, Rangpur',
      topic: 'MS Office, Online Forms & Print Studio Operations',
    },
  ],
  responsibilities: [
    'Following up shipment schedule with merchandisers, factory & buying house.',
    'Preparing total export reports and coordinating with Bank & head office.',
    'Uploading online bookings, invoices, packing lists, CO, and GSP on portal.',
    'Checking transport bills, C&F bills, and FCR/HBL submissions on time.',
    'Maintaining organized filing systems for fast tracking and audit readiness.',
  ].join('\n'),
  educations: [
    {
      id: 'edu-1',
      degree: 'Masters of Business Administration (MBA)',
      institution: 'BGMEA University of Fashion & Technology (BUFT)',
      subject: 'Apparel Merchandising',
      board: 'UGC',
      session: '2021-2022',
      result: 'CGPA 3.45 (out of 4.00)',
      passingYear: '2023',
    },
    {
      id: 'edu-2',
      degree: 'Higher Secondary Certificate (HSC)',
      institution: 'Govt. Science College',
      subject: 'Science',
      board: 'Dhaka',
      session: '2015-2016',
      result: 'GPA 4.67 (out of 5.00)',
      passingYear: '2017',
    },
    {
      id: 'edu-3',
      degree: 'Secondary School Certificate (SSC)',
      institution: 'Dogair Model High School',
      subject: 'Science',
      board: 'Dhaka',
      session: '2013-2014',
      result: 'GPA 5.00 (out of 5.00)',
      passingYear: '2015',
    },
  ],
  skills: [
    'Export Operation & Logistics',
    'Commercial Banking & Documentation',
    'Client Handling & Communication',
    'Report Preparation & Tracking',
    'Team Leadership',
  ].join('\n'),
  softSkills: ['Teamwork & Collaboration', 'Problem-Solving', 'Time Management', 'Leadership'].join('\n'),
  computerSkills: ['Microsoft Word', 'Microsoft Excel', 'Microsoft PowerPoint', 'Google Workspace', 'Internet Browsing'].join('\n'),
  interests: ['Travelling', 'Reading Books', 'Cricket', 'Photography'].join('\n'),
  license: 'Electrician / Technical Trade Certificate',
  achievements: [
    'Willing to work in a team for promising achievements.',
    'Ability to motivate people and handle deadlines calmly.',
    'Sincere, dutiful, and eager to learn new technologies.',
  ].join('\n'),
  extraCurriculum: [
    'Volunteer at Red Crescent Society local branch.',
    'Class Representative at College.',
    'Practical Project & Seminar Presenter.',
  ].join('\n'),
  languages: [
    { id: 'lang-1', name: 'Bangla', note: 'Mother Tongue (Native)', level: 5 },
    { id: 'lang-2', name: 'English', note: 'Business Standard & Full Working Knowledge', level: 4 },
  ],
  fatherName: 'Md. Abdul Karim',
  motherName: 'Mrs. Nurjahan Begum',
  dob: '1st January 1999',
  nationality: 'Bangladeshi (by birth)',
  religion: 'Islam',
  maritalStatus: 'Single',
  gender: 'Male',
  bloodGroup: 'B (+VE)',
  height: '5 Feet 7 Inch',
  weight: '65 Kg',
  nid: '3761850308',
  references: [
    {
      id: 'ref-1',
      name: 'Md. Kazi Jakaria',
      role: 'Sub-Assistant Engineer',
      org: 'Roads and Highways Department',
      contact: '+880 1738-779876',
      email: 'jakaria@example.com',
    },
    {
      id: 'ref-2',
      name: 'Dr. Mahabub Hasan',
      role: 'Senior Officer',
      org: 'Dhaka Medical Center',
      contact: '+880 1516-188921',
      email: 'mahabub@example.com',
    },
  ],
  declaration:
    'I, the undersigned, hereby declare that to the best of my knowledge and belief, the above mentioned particulars are true and correctly described by me.',
  signatureDate: '',
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch
  ));
}

function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

function buildStars(level: number, color: string): string {
  let out = '';
  for (let i = 1; i <= 5; i += 1) {
    out += `<span style="color:${i <= level ? color : '#CBD5E1'};font-size:11px;margin-right:1px;">★</span>`;
  }
  return out;
}

function buildBar(level: number, fillColor: string, trackColor = 'rgba(255,255,255,0.28)'): string {
  const pct = Math.max(10, Math.min(100, level * 20));
  return `<div style="height:6px;width:100%;background:${trackColor};border-radius:3px;overflow:hidden;"><div style="height:100%;width:${pct}%;background:${fillColor};"></div></div>`;
}

function buildCvPagesHtml(
  data: CvData,
  templateId: CvTemplateId,
  primaryColor: string,
  sidebarBg: string,
  fontFamily: string,
  fontScale: number,
  showSections: Record<string, boolean>
): string {
  const fs = (px: number) => `${(px * (fontScale / 100)).toFixed(1)}px`;
  const respList = splitLines(data.responsibilities);
  const skillList = splitLines(data.skills);
  const softList = splitLines(data.softSkills);
  const compList = splitLines(data.computerSkills);
  const interestList = splitLines(data.interests);
  const achieveList = splitLines(data.achievements);
  const extraList = splitLines(data.extraCurriculum);

  const photoHtml = (clsStyle: string) =>
    data.photoDataUrl
      ? `<img src="${data.photoDataUrl}" alt="Photo" style="${clsStyle}object-fit:cover;" />`
      : `<div style="${clsStyle}display:flex;align-items:center;justify-content:center;background:#E2E8F0;color:#475569;font-size:${fs(10)};text-align:center;">ছবি</div>`;

  const personalRows = [
    ["Father's Name", data.fatherName],
    ["Mother's Name", data.motherName],
    ['Present Address', data.presentAddress],
    ['Permanent Address', data.permanentAddress],
    ['Date of Birth', data.dob],
    ['Nationality', data.nationality],
    ['Religion', data.religion],
    ['Gender', data.gender],
    ['Marital Status', data.maritalStatus],
    ['Height', data.height],
    ['Weight', data.weight],
    ['Blood Group', data.bloodGroup],
    ['National ID', data.nid],
  ].filter(([, val]) => val.trim() !== '');

  // -------------------------------------------------------------------------
  // TEMPLATE 1: Navy Executive
  // -------------------------------------------------------------------------
  if (templateId === 'navy-executive') {
    const pill = (text: string) =>
      `<div style="border:1.5px solid #fff;border-radius:6px;padding:3px 10px;text-align:center;color:#fff;font-weight:700;font-size:${fs(11)};letter-spacing:0.6px;margin:14px 0 8px;">${escapeHtml(text)}</div>`;
    const boxTitle = (text: string) =>
      `<div style="text-align:center;margin:12px 0 7px;"><span style="display:inline-block;border:1.5px solid #1E293B;border-radius:6px;padding:2px 14px;font-weight:700;font-size:${fs(11)};letter-spacing:0.5px;color:#0F172A;">${escapeHtml(text)}</span></div>`;

    return `
    <div class="cv-page" style="font-family:${fontFamily};display:flex;min-height:297mm;width:210mm;background:#fff;color:#1E293B;overflow:hidden;">
      <aside style="width:66mm;background:${sidebarBg};color:#F8FAFC;padding:20px 14px;flex-shrink:0;">
        <div style="text-align:center;margin-bottom:14px;">
          ${photoHtml('width:118px;height:138px;border-radius:14px;border:3px solid #fff;display:inline-block;')}
        </div>
        ${pill('CONTACT')}
        <div style="font-size:${fs(10.2)};line-height:1.55;">
          ${data.phone ? `<div style="margin-bottom:6px;"><strong>Phone:</strong><br/>${escapeHtml(data.phone)}</div>` : ''}
          ${data.email ? `<div style="margin-bottom:6px;word-break:break-all;"><strong>Email:</strong><br/>${escapeHtml(data.email)}</div>` : ''}
          ${data.presentAddress ? `<div><strong>Present Address:</strong><br/>${escapeHtml(data.presentAddress)}</div>` : ''}
        </div>
        ${showSections.skills && skillList.length ? `${pill('EXPERTISE')}<ul style="margin:0;padding-left:16px;font-size:${fs(10.2)};line-height:1.6;">${skillList.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>` : ''}
        ${showSections.interests && interestList.length ? `${pill('INTEREST')}<ul style="margin:0;padding-left:16px;font-size:${fs(10.2)};line-height:1.6;">${interestList.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>` : ''}
        ${showSections.languages && data.languages.length ? `${pill('LANGUAGE SKILLS')}<div style="font-size:${fs(10.2)};line-height:1.6;">${data.languages.map((l) => `<div style="margin-bottom:4px;"><strong>${escapeHtml(l.name)}:</strong> ${escapeHtml(l.note)}</div>`).join('')}</div>` : ''}
      </aside>
      <main style="flex:1;padding:18px 20px;">
        <div style="background:${primaryColor};color:#fff;padding:13px 16px;text-align:center;margin:-18px -20px 14px;">
          <div style="font-size:${fs(24)};font-weight:800;letter-spacing:1.2px;">${escapeHtml(data.fullName)}</div>
          ${data.tagline ? `<div style="font-size:${fs(10.5)};opacity:0.88;margin-top:2px;">${escapeHtml(data.tagline)}</div>` : ''}
        </div>
        ${showSections.objective && data.objective ? `${boxTitle('CAREER OBJECTIVE')}<p style="font-size:${fs(10.6)};line-height:1.58;margin:0;text-align:justify;">${escapeHtml(data.objective)}</p>` : ''}
        ${showSections.experience && data.experiences.length ? `${boxTitle('JOB EXPERIENCE')}${data.experiences.map((exp, i) => `
          <table style="width:100%;font-size:${fs(10.5)};line-height:1.45;margin-bottom:6px;border-collapse:collapse;">
            <tr><td style="width:110px;font-weight:600;">${i + 1}. Organization</td><td style="width:10px;">:</td><td style="font-weight:700;">${escapeHtml(exp.organization)}</td></tr>
            <tr><td style="padding-left:12px;">Designation</td><td>:</td><td>${escapeHtml(exp.designation)}</td></tr>
            <tr><td style="padding-left:12px;">Duration</td><td>:</td><td>${escapeHtml(exp.duration)}</td></tr>
            ${exp.address ? `<tr><td style="padding-left:12px;">Address</td><td>:</td><td>${escapeHtml(exp.address)}</td></tr>` : ''}
          </table>`).join('')}` : ''}
        ${showSections.responsibilities && respList.length ? `${boxTitle('JOB RESPONSIBILITIES')}<ul style="margin:0;padding-left:18px;font-size:${fs(10.3)};line-height:1.52;">${respList.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>` : ''}
        ${showSections.education && data.educations.length ? `${boxTitle('EDUCATION')}${data.educations.map((edu) => `
          <div style="margin-bottom:9px;">
            <div style="font-weight:700;font-size:${fs(10.8)};text-decoration:underline;margin-bottom:2px;">${escapeHtml(edu.degree)}</div>
            <table style="width:100%;font-size:${fs(10.3)};line-height:1.42;border-collapse:collapse;">
              <tr><td style="width:105px;">Institution</td><td style="width:10px;">:</td><td>${escapeHtml(edu.institution)}</td></tr>
              ${edu.subject ? `<tr><td>Subject / Group</td><td>:</td><td>${escapeHtml(edu.subject)}</td></tr>` : ''}
              ${edu.result ? `<tr><td>Result</td><td>:</td><td>${escapeHtml(edu.result)}</td></tr>` : ''}
              ${edu.passingYear ? `<tr><td>Passing Year</td><td>:</td><td>${escapeHtml(edu.passingYear)}</td></tr>` : ''}
            </table>
          </div>`).join('')}` : ''}
        ${showSections.personal && personalRows.length ? `${boxTitle('PERSONAL DETAILS')}<table style="width:100%;font-size:${fs(10.1)};line-height:1.4;border-collapse:collapse;">${personalRows.slice(0, 7).map(([k, v]) => `<tr><td style="width:120px;font-weight:600;">${k}</td><td style="width:10px;">:</td><td>${escapeHtml(v)}</td></tr>`).join('')}</table>` : ''}
      </main>
    </div>`;
  }

  // -------------------------------------------------------------------------
  // TEMPLATE 2: Sky Blue Medical / 2-Page
  // -------------------------------------------------------------------------
  if (templateId === 'sky-blue-medical') {
    const bar = (text: string) =>
      `<div style="background:${primaryColor};color:#fff;font-weight:700;font-size:${fs(11)};padding:4px 10px;letter-spacing:0.4px;margin:12px 0 8px;">${escapeHtml(text)}</div>`;
    const sideTitle = (text: string) =>
      `<div style="font-weight:700;font-size:${fs(11)};color:#0F172A;border-bottom:1.5px solid #0F172A;padding-bottom:2px;margin:12px 0 6px;">${escapeHtml(text)}</div>`;

    const page1 = `
    <div class="cv-page" style="font-family:${fontFamily};display:flex;min-height:297mm;width:210mm;background:#fff;color:#1E293B;page-break-after:${showSections.page2 ? 'always' : 'auto'};">
      <aside style="width:68mm;background:${sidebarBg};padding:20px 14px;flex-shrink:0;">
        <div style="text-align:center;margin-bottom:12px;">
          ${photoHtml('width:124px;height:124px;border-radius:999px;border:3px solid #1E293B;display:inline-block;')}
        </div>
        ${sideTitle('CONTACT')}
        <div style="font-size:${fs(10.1)};line-height:1.55;">
          ${data.phone ? `<div>☎ ${escapeHtml(data.phone)}</div>` : ''}
          ${data.email ? `<div style="word-break:break-all;">✉ ${escapeHtml(data.email)}</div>` : ''}
          ${data.presentAddress ? `<div>⌂ ${escapeHtml(data.presentAddress)}</div>` : ''}
        </div>
        ${showSections.skills && skillList.length ? `${sideTitle('SKILLS')}<ul style="margin:0;padding-left:15px;font-size:${fs(10)};line-height:1.5;">${skillList.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>` : ''}
        ${showSections.languages && data.languages.length ? `${sideTitle('LANGUAGE')}${data.languages.map((l) => `<div style="display:flex;justify-content:space-between;align-items:center;font-size:${fs(10.2)};margin-bottom:4px;"><strong>${escapeHtml(l.name)}</strong><span>${buildStars(l.level, '#0F172A')}</span></div>`).join('')}` : ''}
        ${showSections.interests && interestList.length ? `${sideTitle('INTERESTS')}<div style="font-size:${fs(10)};line-height:1.5;">${escapeHtml(interestList.join(', '))}</div>` : ''}
      </aside>
      <main style="flex:1;padding:22px 20px;">
        <div style="font-size:${fs(25)};font-weight:800;color:#0F2C59;letter-spacing:0.6px;">${escapeHtml(data.fullName)}</div>
        ${data.tagline ? `<div style="font-size:${fs(11)};color:#334155;margin-top:2px;margin-bottom:8px;">${escapeHtml(data.tagline)}</div>` : ''}
        ${showSections.objective && data.objective ? `${bar('CAREER OBJECTIVE')}<p style="font-size:${fs(10.5)};line-height:1.55;margin:0;text-align:justify;">${escapeHtml(data.objective)}</p>` : ''}
        ${showSections.experience && data.experiences.length ? `${bar('WORK EXPERIENCE')}
          <table style="width:100%;border-collapse:collapse;font-size:${fs(10)};">
            <thead>
              <tr style="background:#F1F5F9;">
                <th style="border:1px solid #334155;padding:5px;">Designation</th>
                <th style="border:1px solid #334155;padding:5px;">Topic / Details</th>
                <th style="border:1px solid #334155;padding:5px;">Organization</th>
                <th style="border:1px solid #334155;padding:5px;">Duration</th>
              </tr>
            </thead>
            <tbody>
              ${data.experiences.map((e) => `<tr>
                <td style="border:1px solid #334155;padding:5px;">${escapeHtml(e.designation)}</td>
                <td style="border:1px solid #334155;padding:5px;">${escapeHtml(e.topic || e.address)}</td>
                <td style="border:1px solid #334155;padding:5px;">${escapeHtml(e.organization)}</td>
                <td style="border:1px solid #334155;padding:5px;text-align:center;">${escapeHtml(e.duration)}</td>
              </tr>`).join('')}
            </tbody>
          </table>` : ''}
        ${showSections.education && data.educations.length ? `${bar('EDUCATION')}
          ${data.educations.map((edu) => `
            <div style="margin-bottom:9px;">
              <div style="font-weight:700;font-size:${fs(10.7)};color:#0F172A;">${escapeHtml(edu.degree)}</div>
              <table style="width:100%;font-size:${fs(10.1)};line-height:1.4;border-collapse:collapse;">
                <tr><td style="width:96px;">Institute</td><td style="width:10px;">:</td><td>${escapeHtml(edu.institution)}</td></tr>
                ${edu.board ? `<tr><td>Board</td><td>:</td><td>${escapeHtml(edu.board)}</td></tr>` : ''}
                ${edu.session ? `<tr><td>Session</td><td>:</td><td>${escapeHtml(edu.session)}</td></tr>` : ''}
                ${edu.subject ? `<tr><td>Group/Subject</td><td>:</td><td>${escapeHtml(edu.subject)}</td></tr>` : ''}
                ${edu.passingYear ? `<tr><td>Passing Year</td><td>:</td><td>${escapeHtml(edu.passingYear)}</td></tr>` : ''}
                ${edu.result ? `<tr><td>Result</td><td>:</td><td>${escapeHtml(edu.result)}</td></tr>` : ''}
              </table>
            </div>`).join('')}` : ''}
      </main>
    </div>`;

    if (!showSections.page2) return page1;

    const page2 = `
    <div class="cv-page" style="font-family:${fontFamily};display:flex;min-height:297mm;width:210mm;background:#fff;color:#1E293B;">
      <aside style="width:68mm;background:${sidebarBg};padding:22px 14px;flex-shrink:0;">
        ${compList.length ? `${bar('COMPUTER PROFICIENCY')}<ul style="margin:0;padding-left:16px;font-size:${fs(10.3)};line-height:1.65;">${compList.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
        ${showSections.references && data.references.length ? `${bar('REFERENCES')}${data.references.map((r) => `
          <div style="font-size:${fs(10)};line-height:1.5;margin-bottom:14px;">
            <div style="font-weight:700;font-size:${fs(10.8)};">${escapeHtml(r.name)}</div>
            <div>${escapeHtml(r.role)}</div>
            <div>${escapeHtml(r.org)}</div>
            ${r.contact ? `<div>Contact: ${escapeHtml(r.contact)}</div>` : ''}
          </div>`).join('')}` : ''}
      </aside>
      <main style="flex:1;padding:22px 20px;">
        ${showSections.personal && personalRows.length ? `${bar('PERSONAL INFORMATION')}
          <table style="width:100%;font-size:${fs(10.8)};line-height:1.7;border-collapse:collapse;">
            ${personalRows.map(([k, v]) => `<tr><td style="width:140px;font-weight:600;">${k}</td><td style="width:14px;">:</td><td>${escapeHtml(v)}</td></tr>`).join('')}
          </table>` : ''}
        ${showSections.declaration ? `${bar('DECLARATION')}<p style="font-size:${fs(10.8)};line-height:1.7;margin-top:8px;">${escapeHtml(data.declaration)}</p>
          <div style="margin-top:68px;">
            <div style="font-size:${fs(10.5)};margin-bottom:18px;">Signature</div>
            <div style="font-weight:700;font-size:${fs(12)};">${escapeHtml(data.fullName)}</div>
            <div style="font-size:${fs(10.5)};margin-top:6px;">Date: ${escapeHtml(data.signatureDate || '....................')}</div>
          </div>` : ''}
      </main>
    </div>`;

    return page1 + page2;
  }

  // -------------------------------------------------------------------------
  // TEMPLATE 3: Classic Navy BD Resume
  // -------------------------------------------------------------------------
  if (templateId === 'classic-navy-bd') {
    const bar = (text: string) =>
      `<div style="background:${primaryColor};color:#fff;font-weight:700;font-size:${fs(12)};padding:4px 10px;margin:12px 0 7px;">${escapeHtml(text)}</div>`;
    return `
    <div class="cv-page" style="font-family:${fontFamily};min-height:297mm;width:210mm;background:#fff;color:#111827;padding:22px 24px;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;">
        <div style="flex:1;">
          <div style="background:${primaryColor};color:#fff;padding:10px 18px;font-size:${fs(26)};font-weight:800;text-align:center;margin-bottom:10px;">Resume of</div>
          <div style="font-size:${fs(14)};font-weight:800;color:${primaryColor};">${escapeHtml(data.fullName)}</div>
          <div style="font-size:${fs(10.8)};line-height:1.5;margin-top:3px;">
            ${data.presentAddress ? `<div><strong>Mailing Address:</strong> ${escapeHtml(data.presentAddress)}</div>` : ''}
            ${data.phone ? `<div><strong>Cell:</strong> ${escapeHtml(data.phone)}</div>` : ''}
            ${data.email ? `<div><strong>Email:</strong> ${escapeHtml(data.email)}</div>` : ''}
          </div>
        </div>
        <div style="border:1.5px solid #1E293B;padding:3px;background:#fff;flex-shrink:0;">
          ${photoHtml('width:105px;height:125px;display:block;')}
        </div>
      </div>

      ${showSections.objective && data.objective ? `${bar('Career Objective')}<p style="font-size:${fs(10.8)};line-height:1.58;margin:0;text-align:justify;">${escapeHtml(data.objective)}</p>` : ''}
      ${showSections.education && data.educations.length ? `${bar('Academic Qualification')}${data.educations.map((edu) => `
        <div style="margin-bottom:8px;">
          <div style="font-weight:700;font-size:${fs(11)};background:#E2E8F0;padding:2px 8px;margin-bottom:3px;">${escapeHtml(edu.degree)}</div>
          <table style="width:100%;font-size:${fs(10.4)};line-height:1.45;border-collapse:collapse;padding-left:8px;">
            <tr><td style="width:120px;font-weight:600;">Institute</td><td style="width:12px;">:</td><td>${escapeHtml(edu.institution)}</td></tr>
            ${edu.subject ? `<tr><td style="font-weight:600;">Group / Subject</td><td>:</td><td>${escapeHtml(edu.subject)}</td></tr>` : ''}
            ${edu.passingYear ? `<tr><td style="font-weight:600;">Passing Year</td><td>:</td><td>${escapeHtml(edu.passingYear)}</td></tr>` : ''}
            ${edu.result ? `<tr><td style="font-weight:600;">Result</td><td>:</td><td>${escapeHtml(edu.result)}</td></tr>` : ''}
            ${edu.board ? `<tr><td style="font-weight:600;">Board</td><td>:</td><td>${escapeHtml(edu.board)}</td></tr>` : ''}
          </table>
        </div>`).join('')}` : ''}
      ${showSections.experience && data.experiences.length ? `${bar('Job Experience')}${data.experiences.map((exp) => `
        <div style="font-size:${fs(10.4)};line-height:1.45;margin-bottom:6px;">
          <strong>${escapeHtml(exp.designation)}</strong> — ${escapeHtml(exp.organization)} (${escapeHtml(exp.duration)})${exp.address ? `, ${escapeHtml(exp.address)}` : ''}
        </div>`).join('')}` : ''}
      ${showSections.personal && personalRows.length ? `${bar('Personal Details')}<table style="width:100%;font-size:${fs(10.5)};line-height:1.5;border-collapse:collapse;">
        ${personalRows.map(([k, v]) => `<tr><td style="width:165px;font-weight:600;">• ${k}</td><td style="width:14px;">:</td><td>${escapeHtml(v)}</td></tr>`).join('')}
      </table>` : ''}
      ${showSections.languages && data.languages.length ? `${bar('Language Proficiency')}<ul style="margin:0;padding-left:20px;font-size:${fs(10.5)};line-height:1.55;">${data.languages.map((l) => `<li><strong>${escapeHtml(l.name)}:</strong> ${escapeHtml(l.note)}</li>`).join('')}</ul>` : ''}
      ${compList.length ? `${bar('Computer Skill')}<ul style="margin:0;padding-left:20px;font-size:${fs(10.5)};line-height:1.55;">${compList.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
      ${showSections.declaration ? `${bar('Declaration')}<p style="font-size:${fs(10.5)};line-height:1.55;margin:0 0 28px;">${escapeHtml(data.declaration)}</p><div style="display:flex;justify-content:space-between;font-size:${fs(10.5)};"><div>Date: ${escapeHtml(data.signatureDate || '................')}</div><div style="border-top:1px solid #111;width:160px;text-align:center;padding-top:3px;">Signature</div></div>` : ''}
    </div>`;
  }

  // -------------------------------------------------------------------------
  // TEMPLATE 4: Steel Blue Timeline / 2-Page
  // -------------------------------------------------------------------------
  if (templateId === 'steel-blue-timeline') {
    const timelineDot = (title: string) =>
      `<div style="position:relative;font-size:${fs(14)};font-weight:800;color:#2C3E50;margin:14px 0 6px;"><span style="position:absolute;left:-27px;top:3px;width:13px;height:13px;border-radius:999px;background:#475569;"></span>${escapeHtml(title)}</div>`;
    const sideBox = (text: string) =>
      `<div style="background:rgba(0,0,0,0.16);color:#fff;font-weight:700;font-size:${fs(11.5)};text-align:center;padding:5px 8px;margin:16px 0 8px;letter-spacing:0.4px;">${escapeHtml(text)}</div>`;

    const p1 = `
    <div class="cv-page" style="font-family:${fontFamily};display:flex;min-height:297mm;width:210mm;background:#fff;color:#1E293B;page-break-after:${showSections.page2 ? 'always' : 'auto'};">
      <aside style="width:68mm;background:${sidebarBg};color:#fff;padding:22px 16px;flex-shrink:0;">
        <div style="text-align:center;">
          ${photoHtml('width:118px;height:142px;border-radius:999px;border:4px solid #fff;display:inline-block;')}
          <div style="font-size:${fs(18)};font-weight:800;margin-top:10px;letter-spacing:0.6px;">${escapeHtml(data.fullName)}</div>
        </div>
        ${sideBox('CONTACT')}
        <div style="text-align:center;font-size:${fs(10.4)};line-height:1.6;">
          ${data.phone ? `<div>${escapeHtml(data.phone)}</div>` : ''}
          ${data.email ? `<div style="word-break:break-all;text-decoration:underline;">${escapeHtml(data.email)}</div>` : ''}
        </div>
        ${compList.length ? `${sideBox('COMPUTER & TECHNICAL SKILL')}<ul style="margin:0;padding-left:16px;font-size:${fs(10.2)};line-height:1.6;">${compList.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
        ${showSections.interests && interestList.length ? `${sideBox('INTEREST')}<ul style="margin:0;padding-left:16px;font-size:${fs(10.2)};line-height:1.6;">${interestList.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
      </aside>
      <main style="flex:1;padding:22px 24px 22px 34px;position:relative;">
        <div style="position:absolute;left:13px;top:24px;bottom:24px;width:2px;background:#475569;"></div>
        ${showSections.objective && data.objective ? `${timelineDot('CAREER OBJECTIVE')}<p style="font-size:${fs(10.6)};line-height:1.56;margin:0;text-align:justify;">${escapeHtml(data.objective)}</p>` : ''}
        ${showSections.education && data.educations.length ? `${timelineDot('Educational Qualification')}${data.educations.map((edu) => `
          <div style="margin-bottom:9px;">
            <div style="font-weight:700;font-size:${fs(11)};text-decoration:underline;">${escapeHtml(edu.degree)}</div>
            <table style="width:100%;font-size:${fs(10.2)};line-height:1.42;border-collapse:collapse;">
              <tr><td style="width:98px;">Institute</td><td style="width:10px;">:</td><td>${escapeHtml(edu.institution)}</td></tr>
              ${edu.subject ? `<tr><td>Department</td><td>:</td><td>${escapeHtml(edu.subject)}</td></tr>` : ''}
              ${edu.result ? `<tr><td>Result</td><td>:</td><td>${escapeHtml(edu.result)}</td></tr>` : ''}
              ${edu.passingYear ? `<tr><td>Passing Year</td><td>:</td><td>${escapeHtml(edu.passingYear)}</td></tr>` : ''}
              ${edu.board ? `<tr><td>Board</td><td>:</td><td>${escapeHtml(edu.board)}</td></tr>` : ''}
            </table>
          </div>`).join('')}` : ''}
        ${showSections.experience && data.experiences.length ? `${timelineDot('Work Experience')}${data.experiences.map((e) => `
          <table style="width:100%;font-size:${fs(10.2)};line-height:1.45;margin-bottom:8px;border-collapse:collapse;">
            <tr><td style="width:105px;">Company Name</td><td style="width:10px;">:</td><td><strong>${escapeHtml(e.organization)}</strong></td></tr>
            <tr><td>Designation</td><td>:</td><td>${escapeHtml(e.designation)}</td></tr>
            <tr><td>Duration</td><td>:</td><td>${escapeHtml(e.duration)}</td></tr>
            ${e.address ? `<tr><td>Location</td><td>:</td><td>${escapeHtml(e.address)}</td></tr>` : ''}
          </table>`).join('')}` : ''}
        ${data.license ? `${timelineDot('Professional License & Certification')}<div style="font-size:${fs(10.5)};">${escapeHtml(data.license)}</div>` : ''}
        ${achieveList.length ? `${timelineDot('Achievement')}<ul style="margin:0;padding-left:16px;font-size:${fs(10.3)};line-height:1.55;">${achieveList.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>` : ''}
      </main>
    </div>`;

    if (!showSections.page2) return p1;

    const p2 = `
    <div class="cv-page" style="font-family:${fontFamily};display:flex;min-height:297mm;width:210mm;background:#fff;color:#1E293B;">
      <aside style="width:68mm;background:${sidebarBg};color:#fff;padding:22px 16px;flex-shrink:0;">
        ${showSections.languages && data.languages.length ? `${sideBox('LANGUAGE SKILL')}${data.languages.map((l) => `<div style="font-size:${fs(10.3)};line-height:1.5;margin-bottom:8px;"><strong>${escapeHtml(l.name)}:</strong> ${escapeHtml(l.note)}</div>`).join('')}` : ''}
        ${softList.length ? `${sideBox('PERSONAL SKILL')}<ul style="margin:0;padding-left:16px;font-size:${fs(10.5)};line-height:1.7;">${softList.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>` : ''}
      </aside>
      <main style="flex:1;padding:24px 24px 24px 34px;position:relative;">
        <div style="position:absolute;left:13px;top:24px;bottom:24px;width:2px;background:#475569;"></div>
        ${showSections.personal && personalRows.length ? `${timelineDot('Personal Details:')}<table style="width:100%;font-size:${fs(10.6)};line-height:1.68;border-collapse:collapse;">
          ${personalRows.map(([k, v]) => `<tr><td style="width:140px;font-weight:600;">› ${k}</td><td style="width:14px;">:</td><td>${escapeHtml(v)}</td></tr>`).join('')}
        </table>` : ''}
        ${showSections.declaration ? `${timelineDot('Declaration')}<p style="font-size:${fs(10.8)};line-height:1.7;margin:8px 0 80px;">${escapeHtml(data.declaration)}</p>
          <div style="width:200px;border-top:1px dashed #334155;padding-top:6px;font-size:${fs(10.8)};">
            <div><strong>${escapeHtml(data.fullName)}</strong></div>
            <div style="margin-top:6px;">Date: ${escapeHtml(data.signatureDate || '................')}</div>
          </div>` : ''}
      </main>
    </div>`;

    return p1 + p2;
  }

  // -------------------------------------------------------------------------
  // TEMPLATE 5: Teal Modern Executive
  // -------------------------------------------------------------------------
  const heading = (title: string) =>
    `<div style="display:flex;align-items:center;gap:8px;margin:16px 0 8px;border-bottom:1.5px solid #CBD5E1;padding-bottom:4px;"><span style="width:10px;height:10px;border-radius:999px;background:${primaryColor};display:inline-block;"></span><span style="font-weight:800;font-size:${fs(12)};letter-spacing:0.6px;color:#0F172A;text-transform:uppercase;">${escapeHtml(title)}</span></div>`;

  return `
  <div class="cv-page" style="font-family:${fontFamily};display:flex;min-height:297mm;width:210mm;background:#fff;color:#1E293B;">
    <aside style="width:70mm;display:flex;flex-direction:column;flex-shrink:0;">
      <div style="background:#fff;padding:10px 10px 0;text-align:center;">
        ${photoHtml('width:100%;height:205px;border-radius:2px;display:block;')}
      </div>
      <div style="flex:1;background:${sidebarBg};color:#fff;padding:18px 16px;">
        <div style="font-size:${fs(20)};font-weight:800;margin-bottom:12px;">${escapeHtml(data.fullName)}</div>
        <div style="font-size:${fs(11)};font-weight:700;text-transform:uppercase;border-bottom:2px solid #fff;padding-bottom:3px;margin-bottom:8px;">Contacts</div>
        <div style="font-size:${fs(10)};line-height:1.65;margin-bottom:14px;">
          ${data.phone ? `<div>☎ ${escapeHtml(data.phone)}</div>` : ''}
          ${data.email ? `<div style="word-break:break-all;">✉ ${escapeHtml(data.email)}</div>` : ''}
          ${data.linkedin ? `<div>in ${escapeHtml(data.linkedin)}</div>` : ''}
        </div>
        ${showSections.languages && data.languages.length ? `
          <div style="font-size:${fs(11)};font-weight:700;text-transform:uppercase;border-bottom:2px solid #fff;padding-bottom:3px;margin-bottom:8px;">Language Proficiency</div>
          ${data.languages.map((l) => `<div style="margin-bottom:8px;"><div style="font-size:${fs(10.2)};margin-bottom:3px;">${escapeHtml(l.name)}</div>${buildBar(l.level, '#FFFFFF')}</div>`).join('')}` : ''}
        ${showSections.skills && (skillList.length || compList.length || softList.length) ? `
          <div style="font-size:${fs(11)};font-weight:700;text-transform:uppercase;border-bottom:2px solid #fff;padding-bottom:3px;margin:14px 0 8px;">Skills</div>
          ${compList.length ? `<div style="font-weight:700;font-size:${fs(10.3)};margin-bottom:3px;">Technical</div><ul style="margin:0 0 8px;padding-left:15px;font-size:${fs(9.8)};line-height:1.5;">${compList.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
          ${(softList.length ? softList : skillList).length ? `<div style="font-weight:700;font-size:${fs(10.3)};margin-bottom:3px;">Soft</div><ul style="margin:0;padding-left:15px;font-size:${fs(9.8)};line-height:1.5;">${(softList.length ? softList : skillList).map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>` : ''}` : ''}
      </div>
    </aside>
    <main style="flex:1;padding:24px 22px;">
      ${showSections.objective && data.objective ? `${heading('About Me')}<p style="font-size:${fs(10.6)};line-height:1.6;margin:0;text-align:justify;">${escapeHtml(data.objective)}</p>` : ''}
      ${showSections.experience && data.experiences.length ? `${heading('Experience')}${data.experiences.map((e) => `
        <div style="display:flex;gap:12px;margin-bottom:8px;font-size:${fs(10.4)};">
          <div style="width:92px;color:#475569;flex-shrink:0;">${escapeHtml(e.duration)}</div>
          <div><strong>${escapeHtml(e.designation)}</strong> | ${escapeHtml(e.organization)}${e.address ? `<div style="color:#64748B;font-size:${fs(9.8)};">${escapeHtml(e.address)}</div>` : ''}</div>
        </div>`).join('')}` : ''}
      ${showSections.education && data.educations.length ? `${heading('Education')}${data.educations.map((edu) => `
        <div style="margin-bottom:10px;">
          <div style="font-weight:700;font-size:${fs(11)};color:#0F172A;">${escapeHtml(edu.degree)}</div>
          <div style="font-size:${fs(10.2)};color:#334155;">${escapeHtml(edu.subject)}</div>
          <div style="font-size:${fs(10)};font-style:italic;color:#475569;">${escapeHtml(edu.institution)}</div>
          <div style="font-size:${fs(10)};font-weight:700;">${escapeHtml(edu.result)} · ${escapeHtml(edu.passingYear)}</div>
        </div>`).join('')}` : ''}
      ${extraList.length ? `${heading('Extra Curriculum')}<ol style="margin:0;padding-left:18px;font-size:${fs(10.3)};line-height:1.6;">${extraList.map((ex) => `<li>${escapeHtml(ex)}</li>`).join('')}</ol>` : ''}
      ${showSections.references && data.references.length ? `${heading('References')}<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:${fs(9.8)};line-height:1.45;">
        ${data.references.map((r) => `<div><div style="font-weight:700;font-size:${fs(10.4)};">${escapeHtml(r.name)}</div><div style="font-style:italic;">${escapeHtml(r.role)}</div><div>${escapeHtml(r.org)}</div>${r.contact ? `<div>Contact: ${escapeHtml(r.contact)}</div>` : ''}${r.email ? `<div>Email: ${escapeHtml(r.email)}</div>` : ''}</div>`).join('')}
      </div>` : ''}
    </main>
  </div>`;
}

export function CvBuilderEngine() {
  const [templateId, setTemplateId] = useState<CvTemplateId>('navy-executive');
  const [primaryColor, setPrimaryColor] = useState('#0E223A');
  const [sidebarBg, setSidebarBg] = useState('#0E223A');
  const [fontFamily, setFontFamily] = useState("'Inter', 'Hind Siliguri', Arial, sans-serif");
  const [fontScale, setFontScale] = useState(100);
  const [editorTab, setEditorTab] = useState<'design' | 'basic' | 'exp' | 'edu' | 'skills' | 'personal'>('design');

  const [showSections, setShowSections] = useState<Record<string, boolean>>({
    objective: true,
    experience: true,
    responsibilities: true,
    education: true,
    skills: true,
    languages: true,
    interests: true,
    personal: true,
    references: true,
    declaration: true,
    page2: true,
  });

  const [data, setData] = useState<CvData>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_CV, ...(JSON.parse(saved) as Partial<CvData>), photoDataUrl: '' };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_CV;
  });

  useEffect(() => {
    try {
      const { photoDataUrl: _p, ...rest } = data;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
    } catch {
      // Ignore quota errors
    }
  }, [data]);

  function selectTemplate(id: CvTemplateId) {
    setTemplateId(id);
    const meta = TEMPLATES.find((t) => t.id === id);
    if (meta) {
      setPrimaryColor(meta.defaultPrimary);
      setSidebarBg(meta.defaultSidebarBg);
    }
  }

  function updateField<K extends keyof CvData>(key: K, value: CvData[K]) {
    setData((prev) => ({ ...prev, [key]: value }));
  }

  function handlePhotoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('photoDataUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  const previewHtml = useMemo(
    () => buildCvPagesHtml(data, templateId, primaryColor, sidebarBg, fontFamily, fontScale, showSections),
    [data, templateId, primaryColor, sidebarBg, fontFamily, fontScale, showSections]
  );

  function handlePrint() {
    printHtmlContent(
      `${data.fullName || 'CV'} - Resume`,
      previewHtml,
      `@page { size: A4 portrait; margin: 0; } body { margin: 0; padding: 0; background: #fff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } .cv-page { width: 210mm; min-height: 297mm; box-sizing: border-box; }`
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DDD9D0]">
        <div>
          <h3 className="font-serif text-xl font-medium text-[#1A1A19]">
            Professional CV Maker (৫টি সম্পূর্ণ কাস্টমাইজযোগ্য ফরম্যাট)
          </h3>
          <p className="text-xs text-[#57534E]">
            ফরম্যাট নির্বাচন করে তথ্য, ছবি, রঙ ও ফন্ট পরিবর্তন করুন এবং সরাসরি A4 PDF / প্রিন্ট করুন।
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setData(DEFAULT_CV)}
            className="inline-flex items-center gap-1 min-h-[38px] px-3 text-xs border border-[#C5BFB3] bg-white hover:border-[#1A1A19] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            নমুনা তথ্য
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 text-xs font-semibold bg-[#059669] text-white hover:bg-[#047857] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            A4 প্রিন্ট / PDF ডাউনলোড
          </button>
        </div>
      </div>

      {/* Template Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {TEMPLATES.map((tpl) => {
          const active = tpl.id === templateId;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => selectTemplate(tpl.id)}
              className={`p-2.5 text-left border cursor-pointer transition-all ${
                active
                  ? 'border-[#1B365D] bg-[#EFF6FF] ring-1 ring-[#1B365D]'
                  : 'border-[#DDD9D0] bg-white hover:border-[#1B365D]/60'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-5 h-5 rounded-sm border border-black/15 shrink-0"
                  style={{ background: `linear-gradient(90deg, ${tpl.defaultSidebarBg} 45%, ${tpl.defaultPrimary} 45%)` }}
                />
                <span className="text-[11px] font-semibold text-[#1A1A19] truncate">{tpl.label}</span>
              </div>
              <p className="mt-1 text-[10px] text-[#57534E] line-clamp-1">{tpl.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Editor Column */}
        <div className="xl:col-span-5 space-y-4">
          <div className="grid grid-cols-3 sm:grid-cols-6 border border-[#DDD9D0] bg-white divide-x divide-y sm:divide-y-0 divide-[#EBE7DF]">
            {([
              ['design', 'ডিজাইন'],
              ['basic', 'তথ্য/ছবি'],
              ['exp', 'অভিজ্ঞতা'],
              ['edu', 'শিক্ষা'],
              ['skills', 'দক্ষতা'],
              ['personal', 'ব্যক্তিগত'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setEditorTab(key)}
                className={`py-2 px-1 text-[11px] font-semibold cursor-pointer ${
                  editorTab === key ? 'bg-[#1B365D] text-white' : 'text-[#57534E] hover:bg-[#F8F7F4]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="border border-[#DDD9D0] bg-white p-4 space-y-3.5 max-h-[720px] overflow-y-auto">
            {editorTab === 'design' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    প্রধান রঙ (Primary)
                    <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="mt-1 block h-9 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" />
                  </label>
                  <label className="text-xs font-medium">
                    সাইডবার ব্যাকগ্রাউন্ড
                    <input type="color" value={sidebarBg} onChange={(e) => setSidebarBg(e.target.value)} className="mt-1 block h-9 w-full border border-[#C5BFB3] p-0.5 cursor-pointer" />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    ফন্ট
                    <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)} className="mt-1 block w-full px-2 py-2 border border-[#C5BFB3] bg-white text-xs">
                      <option value="'Inter', 'Hind Siliguri', Arial, sans-serif">Inter / Hind Siliguri</option>
                      <option value="Georgia, 'Tiro Bangla', serif">Classic Serif</option>
                      <option value="Arial, 'Noto Sans Bengali', sans-serif">Clean Arial</option>
                    </select>
                  </label>
                  <label className="text-xs font-medium">
                    লেখার সাইজ ({fontScale}%)
                    <input type="range" min={85} max={115} value={fontScale} onChange={(e) => setFontScale(Number(e.target.value))} className="mt-3 w-full" />
                  </label>
                </div>

                <div className="pt-2 border-t border-[#EBE7DF]">
                  <p className="text-xs font-semibold mb-2">কোন সেকশনগুলো দেখাবে</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {([
                      ['objective', 'Career Objective'],
                      ['experience', 'Experience'],
                      ['responsibilities', 'Responsibilities'],
                      ['education', 'Education'],
                      ['skills', 'Skills / Expertise'],
                      ['languages', 'Languages'],
                      ['interests', 'Interests'],
                      ['personal', 'Personal Details'],
                      ['references', 'References'],
                      ['declaration', 'Declaration'],
                      ['page2', '২য় পাতা (2-Page)'],
                    ] as const).map(([key, label]) => (
                      <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(showSections[key])}
                          onChange={(e) => setShowSections((prev) => ({ ...prev, [key]: e.target.checked }))}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}

            {editorTab === 'basic' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EBE7DF]">
                  <span className="text-xs font-semibold">পাসপোর্ট ছবি</span>
                  <div className="flex gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-[#1B365D] text-white cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> ছবি আপলোড
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
                    </label>
                    {data.photoDataUrl && (
                      <button type="button" onClick={() => updateField('photoDataUrl', '')} className="px-2.5 py-1.5 text-xs border border-[#881337]/40 text-[#881337] cursor-pointer">
                        মুছুন
                      </button>
                    )}
                  </div>
                </div>
                <input value={data.fullName} onChange={(e) => updateField('fullName', e.target.value)} placeholder="পূর্ণ নাম" className="w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
                <input value={data.tagline} onChange={(e) => updateField('tagline', e.target.value)} placeholder="পদবি / সাবটাইটেল" className="w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input value={data.phone} onChange={(e) => updateField('phone', e.target.value)} placeholder="মোবাইল নম্বর" className="px-3 py-2 border border-[#C5BFB3] text-sm" />
                  <input value={data.email} onChange={(e) => updateField('email', e.target.value)} placeholder="ইমেইল" className="px-3 py-2 border border-[#C5BFB3] text-sm" />
                </div>
                <input value={data.linkedin} onChange={(e) => updateField('linkedin', e.target.value)} placeholder="LinkedIn / ওয়েবসাইট" className="w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
                <input value={data.presentAddress} onChange={(e) => updateField('presentAddress', e.target.value)} placeholder="বর্তমান ঠিকানা" className="w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
                <textarea rows={3} value={data.objective} onChange={(e) => updateField('objective', e.target.value)} placeholder="Career Objective / About Me" className="w-full px-3 py-2 border border-[#C5BFB3] text-sm" />
              </div>
            )}

            {editorTab === 'exp' && (
              <div className="space-y-3">
                {data.experiences.map((exp, idx) => (
                  <div key={exp.id} className="p-3 border border-[#DDD9D0] bg-[#FAF9F7] space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>অভিজ্ঞতা #{idx + 1}</span>
                      <button type="button" onClick={() => updateField('experiences', data.experiences.filter((x) => x.id !== exp.id))} className="text-[#881337] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                    <input value={exp.organization} onChange={(e) => updateField('experiences', data.experiences.map((x) => x.id === exp.id ? { ...x, organization: e.target.value } : x))} placeholder="প্রতিষ্ঠানের নাম" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                    <div className="grid grid-cols-2 gap-2">
                      <input value={exp.designation} onChange={(e) => updateField('experiences', data.experiences.map((x) => x.id === exp.id ? { ...x, designation: e.target.value } : x))} placeholder="পদবি" className="px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                      <input value={exp.duration} onChange={(e) => updateField('experiences', data.experiences.map((x) => x.id === exp.id ? { ...x, duration: e.target.value } : x))} placeholder="সময়কাল" className="px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                    </div>
                    <input value={exp.address} onChange={(e) => updateField('experiences', data.experiences.map((x) => x.id === exp.id ? { ...x, address: e.target.value } : x))} placeholder="ঠিকানা" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                    <input value={exp.topic || ''} onChange={(e) => updateField('experiences', data.experiences.map((x) => x.id === exp.id ? { ...x, topic: e.target.value } : x))} placeholder="টপিক / কাজের ক্ষেত্র" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                  </div>
                ))}
                <button type="button" onClick={() => updateField('experiences', [...data.experiences, { id: `exp-${Date.now()}`, organization: '', designation: '', duration: '', address: '' }])} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs bg-[#1B365D] text-white cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> অভিজ্ঞতা যোগ করুন
                </button>
                <label className="block text-xs font-semibold pt-2 border-t border-[#EBE7DF]">
                  Job Responsibilities (প্রতি লাইনে ১টি)
                  <textarea rows={4} value={data.responsibilities} onChange={(e) => updateField('responsibilities', e.target.value)} className="mt-1 w-full px-2.5 py-2 border border-[#C5BFB3] text-xs font-normal" />
                </label>
              </div>
            )}

            {editorTab === 'edu' && (
              <div className="space-y-3">
                {data.educations.map((edu, idx) => (
                  <div key={edu.id} className="p-3 border border-[#DDD9D0] bg-[#FAF9F7] space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>শিক্ষাগত যোগ্যতা #{idx + 1}</span>
                      <button type="button" onClick={() => updateField('educations', data.educations.filter((x) => x.id !== edu.id))} className="text-[#881337] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                    <input value={edu.degree} onChange={(e) => updateField('educations', data.educations.map((x) => x.id === edu.id ? { ...x, degree: e.target.value } : x))} placeholder="ডিগ্রির নাম (SSC / HSC / MBA)" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                    <input value={edu.institution} onChange={(e) => updateField('educations', data.educations.map((x) => x.id === edu.id ? { ...x, institution: e.target.value } : x))} placeholder="প্রতিষ্ঠান" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                    <div className="grid grid-cols-2 gap-2">
                      <input value={edu.subject} onChange={(e) => updateField('educations', data.educations.map((x) => x.id === edu.id ? { ...x, subject: e.target.value } : x))} placeholder="গ্রুপ / বিষয়" className="px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                      <input value={edu.board} onChange={(e) => updateField('educations', data.educations.map((x) => x.id === edu.id ? { ...x, board: e.target.value } : x))} placeholder="বোর্ড" className="px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                      <input value={edu.result} onChange={(e) => updateField('educations', data.educations.map((x) => x.id === edu.id ? { ...x, result: e.target.value } : x))} placeholder="ফলাফল (GPA/CGPA)" className="px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                      <input value={edu.passingYear} onChange={(e) => updateField('educations', data.educations.map((x) => x.id === edu.id ? { ...x, passingYear: e.target.value } : x))} placeholder="পাসের সন" className="px-2.5 py-1.5 border border-[#C5BFB3] bg-white text-xs" />
                    </div>
                  </div>
                ))}
                <button type="button" onClick={() => updateField('educations', [...data.educations, { id: `edu-${Date.now()}`, degree: '', institution: '', subject: '', board: '', session: '', result: '', passingYear: '' }])} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs bg-[#1B365D] text-white cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> শিক্ষাগত যোগ্যতা যোগ করুন
                </button>
              </div>
            )}

            {editorTab === 'skills' && (
              <div className="space-y-3">
                <label className="block text-xs font-semibold">Expertise / Skills (প্রতি লাইনে ১টি)<textarea rows={3} value={data.skills} onChange={(e) => updateField('skills', e.target.value)} className="mt-1 w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs font-normal" /></label>
                <label className="block text-xs font-semibold">Computer / Technical Skills<textarea rows={3} value={data.computerSkills} onChange={(e) => updateField('computerSkills', e.target.value)} className="mt-1 w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs font-normal" /></label>
                <label className="block text-xs font-semibold">Soft / Personal Skills<textarea rows={2} value={data.softSkills} onChange={(e) => updateField('softSkills', e.target.value)} className="mt-1 w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs font-normal" /></label>
                <label className="block text-xs font-semibold">Interests<textarea rows={2} value={data.interests} onChange={(e) => updateField('interests', e.target.value)} className="mt-1 w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs font-normal" /></label>
                <label className="block text-xs font-semibold">Achievements / Extra Curriculum<textarea rows={3} value={data.extraCurriculum} onChange={(e) => updateField('extraCurriculum', e.target.value)} className="mt-1 w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs font-normal" /></label>
                <div className="space-y-2 pt-2 border-t border-[#EBE7DF]">
                  <p className="text-xs font-semibold">ভাষা (Language Proficiency)</p>
                  {data.languages.map((l) => (
                    <div key={l.id} className="grid grid-cols-12 gap-1.5 items-center">
                      <input value={l.name} onChange={(e) => updateField('languages', data.languages.map((x) => x.id === l.id ? { ...x, name: e.target.value } : x))} placeholder="ভাষা" className="col-span-3 px-2 py-1 border border-[#C5BFB3] text-xs" />
                      <input value={l.note} onChange={(e) => updateField('languages', data.languages.map((x) => x.id === l.id ? { ...x, note: e.target.value } : x))} placeholder="বিবরণ" className="col-span-5 px-2 py-1 border border-[#C5BFB3] text-xs" />
                      <select value={l.level} onChange={(e) => updateField('languages', data.languages.map((x) => x.id === l.id ? { ...x, level: Number(e.target.value) } : x))} className="col-span-3 px-1 py-1 border border-[#C5BFB3] bg-white text-xs">
                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}/5</option>)}
                      </select>
                      <button type="button" onClick={() => updateField('languages', data.languages.filter((x) => x.id !== l.id))} className="col-span-1 text-[#881337] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                  <button type="button" onClick={() => updateField('languages', [...data.languages, { id: `lang-${Date.now()}`, name: '', note: '', level: 4 }])} className="text-xs text-[#1B365D] font-medium hover:underline cursor-pointer">+ ভাষা যোগ করুন</button>
                </div>
              </div>
            )}

            {editorTab === 'personal' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input value={data.fatherName} onChange={(e) => updateField('fatherName', e.target.value)} placeholder="পিতার নাম" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={data.motherName} onChange={(e) => updateField('motherName', e.target.value)} placeholder="মাতার নাম" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={data.dob} onChange={(e) => updateField('dob', e.target.value)} placeholder="জন্ম তারিখ" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={data.nationality} onChange={(e) => updateField('nationality', e.target.value)} placeholder="জাতীয়তা" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={data.religion} onChange={(e) => updateField('religion', e.target.value)} placeholder="ধর্ম" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={data.maritalStatus} onChange={(e) => updateField('maritalStatus', e.target.value)} placeholder="বৈবাহিক অবস্থা" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={data.gender} onChange={(e) => updateField('gender', e.target.value)} placeholder="লিঙ্গ" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={data.bloodGroup} onChange={(e) => updateField('bloodGroup', e.target.value)} placeholder="রক্তের গ্রুপ" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={data.height} onChange={(e) => updateField('height', e.target.value)} placeholder="উচ্চতা" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                  <input value={data.weight} onChange={(e) => updateField('weight', e.target.value)} placeholder="ওজন" className="px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                </div>
                <input value={data.nid} onChange={(e) => updateField('nid', e.target.value)} placeholder="জাতীয় পরিচয়পত্র (NID) নম্বর" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                <input value={data.permanentAddress} onChange={(e) => updateField('permanentAddress', e.target.value)} placeholder="স্থায়ী ঠিকানা" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                <textarea rows={2} value={data.declaration} onChange={(e) => updateField('declaration', e.target.value)} placeholder="Declaration" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                <input value={data.signatureDate} onChange={(e) => updateField('signatureDate', e.target.value)} placeholder="স্বাক্ষরের তারিখ" className="w-full px-2.5 py-1.5 border border-[#C5BFB3] text-xs" />
                <div className="space-y-2 pt-2 border-t border-[#EBE7DF]">
                  <p className="text-xs font-semibold">References</p>
                  {data.references.map((r, i) => (
                    <div key={r.id} className="p-2 border border-[#DDD9D0] bg-[#FAF9F7] space-y-1.5">
                      <div className="flex justify-between text-[11px] font-semibold"><span>Reference #{i + 1}</span><button type="button" onClick={() => updateField('references', data.references.filter((x) => x.id !== r.id))} className="text-[#881337] cursor-pointer"><Trash2 className="w-3 h-3" /></button></div>
                      <input value={r.name} onChange={(e) => updateField('references', data.references.map((x) => x.id === r.id ? { ...x, name: e.target.value } : x))} placeholder="নাম" className="w-full px-2 py-1 border border-[#C5BFB3] bg-white text-xs" />
                      <input value={r.role} onChange={(e) => updateField('references', data.references.map((x) => x.id === r.id ? { ...x, role: e.target.value } : x))} placeholder="পদবি" className="w-full px-2 py-1 border border-[#C5BFB3] bg-white text-xs" />
                      <input value={r.org} onChange={(e) => updateField('references', data.references.map((x) => x.id === r.id ? { ...x, org: e.target.value } : x))} placeholder="প্রতিষ্ঠান" className="w-full px-2 py-1 border border-[#C5BFB3] bg-white text-xs" />
                      <input value={r.contact} onChange={(e) => updateField('references', data.references.map((x) => x.id === r.id ? { ...x, contact: e.target.value } : x))} placeholder="মোবাইল" className="w-full px-2 py-1 border border-[#C5BFB3] bg-white text-xs" />
                    </div>
                  ))}
                  <button type="button" onClick={() => updateField('references', [...data.references, { id: `ref-${Date.now()}`, name: '', role: '', org: '', contact: '', email: '' }])} className="text-xs text-[#1B365D] font-medium hover:underline cursor-pointer">+ রেফারেন্স যোগ করুন</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live A4 Preview Column */}
        <div className="xl:col-span-7 border border-[#DDD9D0] bg-[#475569] p-3 sm:p-5 overflow-auto max-h-[820px]">
          <div className="mx-auto flex flex-col gap-5 items-center" style={{ width: 'fit-content' }}>
            <div dangerouslySetInnerHTML={{ __html: previewHtml }} className="shadow-xl space-y-5" />
          </div>
        </div>
      </div>
    </div>
  );
}
