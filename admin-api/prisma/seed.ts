import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const hashedPassword = await bcrypt.hash('Admin123!', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@hackmate.com' },
    update: {},
    create: {
      email: 'admin@hackmate.com',
      username: 'admin',
      password: hashedPassword,
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
      isActive: true,
    },
  });
  console.log(`Created admin user: ${admin.email}`);

  const category = await prisma.category.upsert({
    where: { name: 'Technology' },
    update: {},
    create: {
      name: 'Technology',
      slug: 'technology',
      description: 'Articles about technology, software, and digital innovation',
      icon: 'code',
    },
  });
  console.log(`Created category: ${category.name}`);

  const tag = await prisma.tag.upsert({
    where: { name: 'coding' },
    update: {},
    create: {
      name: 'coding',
      slug: 'coding',
    },
  });
  console.log(`Created tag: ${tag.name}`);

  const settings = [
    { key: 'site_name', value: 'HackMate', group: 'general' },
    { key: 'site_description', value: 'A modern blog platform for developers and tech enthusiasts', group: 'general' },
    { key: 'site_url', value: 'http://localhost:3000', group: 'general' },
    { key: 'site_logo', value: '', group: 'general' },
    { key: 'site_favicon', value: '', group: 'general' },
    { key: 'admin_email', value: 'admin@hackmate.com', group: 'general' },
    { key: 'posts_per_page', value: '10', group: 'content' },
    { key: 'allow_comments', value: 'true', group: 'content' },
    { key: 'comment_approval', value: 'manual', group: 'content' },
    { key: 'social_facebook', value: '', group: 'social' },
    { key: 'social_twitter', value: '', group: 'social' },
    { key: 'social_instagram', value: '', group: 'social' },
    { key: 'social_linkedin', value: '', group: 'social' },
    { key: 'social_youtube', value: '', group: 'social' },
    { key: 'smtp_host', value: 'smtp.gmail.com', group: 'email' },
    { key: 'smtp_port', value: '587', group: 'email' },
    { key: 'smtp_user', value: '', group: 'email' },
    { key: 'smtp_pass', value: '', group: 'email' },
    { key: 'maintenance_mode', value: 'false', group: 'general' },
    { key: 'timezone', value: 'UTC', group: 'general' },
    { key: 'language', value: 'en', group: 'general' },
    { key: 'meta_title', value: 'HackMate - Tech Blog', group: 'seo' },
    { key: 'meta_description', value: 'Discover the latest in technology, coding, and digital innovation', group: 'seo' },
  ];

  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: { value: setting.value, group: setting.group },
      create: setting,
    });
  }
  console.log(`Created ${settings.length} settings`);

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
