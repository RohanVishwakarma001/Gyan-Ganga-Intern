import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { env } from "../src/config/env.js";

const prisma = new PrismaClient();

const PLANS = [
  {
    durationMonths: 1,
    name: "1-Month Internship",
    price: 19900, // ₹199
    applicationQuota: 1,
    popular: false,
    perks: [
      "Apply to a single project",
      "Offer letter on payment",
      "Resume & LinkedIn tools",
      "Completion certificate",
    ],
  },
  {
    durationMonths: 2,
    name: "2-Month Internship",
    price: 29900, // ₹299
    applicationQuota: 2,
    popular: false,
    perks: [
      "Apply to two projects",
      "Everything in 1-month",
      "Priority application review",
      "Deeper project scope",
    ],
  },
  {
    durationMonths: 3,
    name: "3-Month Internship",
    price: 39900, // ₹399
    applicationQuota: 3,
    popular: true,
    perks: [
      "Apply to three projects",
      "Everything in 2-month",
      "Mentor check-ins (advanced)",
      "Capstone-grade work",
    ],
  },
];

const PROJECTS = [
  {
    title: "Full-Stack Internship Portal",
    summary:
      "Build a tiered internship platform with payments and an admin panel.",
    description:
      "Implement enrolment, Razorpay payments, a quota-enforced application pipeline and an admin approval workflow. A great end-to-end systems project.",
    techStack: ["React", "Node.js", "PostgreSQL", "Prisma"],
    difficulty: "Advanced",
    seats: 8,
    eligibleTiers: [2, 3],
    status: "published",
  },
  {
    title: "AI Resume Analyzer",
    summary:
      "A tool that scores resumes for ATS compatibility and suggests improvements.",
    description:
      "Parse resumes, compute a keyword-gap score against a target role, and produce actionable bullet rewrites. Optionally backed by an LLM.",
    techStack: ["React", "Node.js", "NLP"],
    difficulty: "Intermediate",
    seats: 12,
    eligibleTiers: [1, 2, 3],
    status: "published",
  },
  {
    title: "Landing Page & Design System",
    summary:
      "Craft a polished, animated marketing site with a reusable component library.",
    description:
      "Design tokens, Tailwind config, and a set of accessible components (Button, Card, Modal) with Framer Motion micro-interactions.",
    techStack: ["React", "Tailwind", "Framer Motion"],
    difficulty: "Beginner",
    seats: 15,
    eligibleTiers: [1, 2, 3],
    status: "published",
  },
  {
    title: "Realtime Analytics Dashboard",
    summary: "Visualize revenue, conversion funnels and cohort charts.",
    description:
      "Aggregate platform data and render interactive charts. Focus on data modeling, caching and clean visualizations.",
    techStack: ["React", "Recharts", "Node.js"],
    difficulty: "Intermediate",
    seats: 10,
    eligibleTiers: [3],
    status: "published",
  },
];

async function main() {
  // Plans (idempotent on durationMonths)
  for (const p of PLANS) {
    await prisma.internshipPlan.upsert({
      where: { durationMonths: p.durationMonths },
      update: {
        name: p.name,
        price: p.price,
        applicationQuota: p.applicationQuota,
        perks: p.perks,
        popular: p.popular,
      },
      create: p,
    });
  }
  console.log(`✓ seeded ${PLANS.length} plans`);

  // Admin user
  const passwordHash = await bcrypt.hash(env.seed.adminPassword, 11);
  const admin = await prisma.user.upsert({
    where: { email: env.seed.adminEmail.toLowerCase() },
    update: { role: "super_admin", isVerified: true },
    create: {
      name: "GYAN GANGA Admin",
      email: env.seed.adminEmail.toLowerCase(),
      passwordHash,
      role: "super_admin",
      isVerified: true,
      profile: { create: {} },
    },
  });
  console.log(`✓ admin user → ${admin.email} / ${env.seed.adminPassword}`);

  // Sample published projects (skip if any project already exists)
  const existing = await prisma.project.count();
  if (existing === 0) {
    for (const proj of PROJECTS) {
      await prisma.project.create({ data: { ...proj, createdById: admin.id } });
    }
    console.log(`✓ seeded ${PROJECTS.length} sample projects`);
  } else {
    console.log(
      `• projects already present (${existing}) — skipping sample projects`,
    );
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
