'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, BarChart3, Download, ExternalLink, Eye, LogOut, Plus, Users } from 'lucide-react';
import type { AdminCourse, CourseStatsSummary } from '@/lib/courses';
import { createCourse } from '@/app/courses/admin/actions';
import { signOutToCourses, switchAccount } from '@/app/courses/admin/auth-actions';
import CourseCard from './CourseCard';
import { Button, ErrorText, inputClass, useAction } from './ui';
import { useTx } from '@/lib/i18n';

interface Props {
  courses: AdminCourse[];
  stats: CourseStatsSummary;
  adminEmail: string;
  storageConnected: boolean;
}

export default function CoursesAdmin({ courses, stats, adminEmail, storageConnected }: Props) {
  const tx = useTx();
  return (
    <div className="min-h-screen bg-[#F5F7FA] pb-24">
      <header className="bg-[#0A1929] pt-32 pb-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{tx('Manage courses')}</h1>
            <p className="mt-2 text-sm text-gray-400">{tx('Signed in as {email}', { email: adminEmail })}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/courses"
              target="_blank"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6BA4E8] hover:text-white"
            >
              {tx('View the public Courses page')}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Link>
            <form action={switchAccount}>
              <button type="submit" className="text-sm font-medium text-gray-400 hover:text-white">
                {tx('Switch account')}
              </button>
            </form>
            <form action={signOutToCourses}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-sm font-medium text-gray-200 transition hover:border-white/40 hover:text-white"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {tx('Sign out')}
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto mt-8 max-w-5xl space-y-8 px-4 sm:px-6">
        {!storageConnected && (
          <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">{tx('File storage isn’t connected yet, so uploads won’t work.')}</p>
              <p className="mt-1">
                {tx('In Vercel, open this project, go to Storage, create a Blob store with Public access and connect it to this project, then redeploy. You can still create and rename courses in the meantime.')}
              </p>
            </div>
          </div>
        )}

        <StatsOverview stats={stats} />

        <NewCourseForm />

        {courses.length === 0 ? (
          <p className="rounded-2xl bg-white p-10 text-center text-sm text-[#2C3E50]/70 shadow-sm">
            {tx('No courses yet. Create your first one above.')}
          </p>
        ) : (
          <div className="space-y-6">
            {courses.map((course, index) => (
              <CourseCard
                key={course.id}
                course={course}
                stats={stats.byMaterial}
                isFirst={index === 0}
                isLast={index === courses.length - 1}
                storageConnected={storageConnected}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatsOverview({ stats }: { stats: CourseStatsSummary }) {
  const tx = useTx();
  const tiles = [
    { icon: Users, label: tx('Courses page visits'), value: stats.pageViews7d, sub: tx('{month} in 30 days · {total} total', { month: stats.pageViews30d, total: stats.pageViews }) },
    { icon: Eye, label: tx('Files opened'), value: stats.views7d, sub: tx('{total} total', { total: stats.views }) },
    { icon: Download, label: tx('Files downloaded'), value: stats.downloads7d, sub: tx('{total} total', { total: stats.downloads }) },
  ];

  return (
    <section aria-labelledby="stats-title" className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-[#4A90E2]" aria-hidden="true" />
        <h2 id="stats-title" className="font-semibold text-[#0A1929]">
          {tx('Last 7 days')}
        </h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {tiles.map(({ icon: Icon, label, value, sub }) => (
          <div key={label} className="rounded-xl border border-gray-100 bg-[#F5F7FA] p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#2C3E50]/70">
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-[#0A1929]">{value}</p>
            <p className="mt-1 text-xs text-[#2C3E50]/60">{sub}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-[#2C3E50]/60">
        {tx('Counts are clicks, not unique students. Your own clicks from this admin page aren’t counted; known bots and link previews are filtered out. A page visit counts once per browser tab.')}
      </p>
    </section>
  );
}

function NewCourseForm() {
  const tx = useTx();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const { pending, error, run } = useAction();

  return (
    <section aria-labelledby="new-course-title" className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 id="new-course-title" className="mb-4 font-semibold text-[#0A1929]">
        {tx('Add a course')}
      </h2>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => createCourse({ title, description }), () => {
            setTitle('');
            setDescription('');
          });
        }}
      >
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#2C3E50]">{tx('Course name')}</span>
          <input
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tx('e.g. AI & Automation — ESDES M2')}
            maxLength={200}
            required
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#2C3E50]">
            {tx('Short description')} <span className="font-normal text-gray-400">({tx('optional')})</span>
          </span>
          <textarea
            className={inputClass}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder={tx('Who it\'s for, semester, schedule…')}
          />
        </label>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" variant="primary" pending={pending} disabled={!title.trim()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {tx('Add course')}
        </Button>
      </form>
    </section>
  );
}
