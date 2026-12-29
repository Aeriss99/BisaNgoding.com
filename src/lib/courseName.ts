/** Course title without the leading "Kelas " (Indonesian) so it reads well inside sentences. */
export function courseName(course: { title: string }): string {
  return course.title.replace(/^Kelas /, '');
}
