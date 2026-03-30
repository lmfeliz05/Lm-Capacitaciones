import { BadRequestException } from '@nestjs/common';
import { CourseWorkflowStatus } from './course-workflow-status.enum';
import {
  assertPublishTransitionAllowed,
  assertUniqueIds,
  clampPosition,
  getDraftStatusFromCurrent,
  slugifyCourse,
} from './courses.utils';

describe('courses.utils', () => {
  it('slugifyCourse should normalize text and spaces', () => {
    expect(slugifyCourse('  Curso de Azure Data!  ')).toBe(
      'curso-de-azure-data',
    );
    expect(slugifyCourse('React   +   Next.js')).toBe('react-nextjs');
  });

  it('clampPosition should stay inside bounds', () => {
    expect(clampPosition(0, 1, 4)).toBe(1);
    expect(clampPosition(6, 1, 4)).toBe(4);
    expect(clampPosition(3, 1, 4)).toBe(3);
  });

  it('getDraftStatusFromCurrent should keep archived as archived', () => {
    expect(getDraftStatusFromCurrent(CourseWorkflowStatus.PUBLISHED)).toBe(
      CourseWorkflowStatus.DRAFT,
    );
    expect(getDraftStatusFromCurrent(CourseWorkflowStatus.ARCHIVED)).toBe(
      CourseWorkflowStatus.ARCHIVED,
    );
  });

  it('assertPublishTransitionAllowed should reject archived status', () => {
    expect(() =>
      assertPublishTransitionAllowed(CourseWorkflowStatus.ARCHIVED),
    ).toThrow(BadRequestException);
    expect(() =>
      assertPublishTransitionAllowed(CourseWorkflowStatus.DRAFT),
    ).not.toThrow();
  });

  it('assertUniqueIds should reject duplicated ids', () => {
    expect(() => assertUniqueIds(['a', 'b', 'a'], 'section')).toThrow(
      BadRequestException,
    );
    expect(() => assertUniqueIds(['a', 'b', 'c'], 'section')).not.toThrow();
  });
});
