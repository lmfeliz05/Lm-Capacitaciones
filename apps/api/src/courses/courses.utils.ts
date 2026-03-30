import { BadRequestException } from '@nestjs/common';
import { CourseWorkflowStatus } from './course-workflow-status.enum';

export function slugifyCourse(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function clampPosition(input: number, min: number, max: number): number {
  if (max < min) {
    return min;
  }

  return Math.max(min, Math.min(max, input));
}

export function getDraftStatusFromCurrent(
  status: CourseWorkflowStatus,
): CourseWorkflowStatus {
  if (status === CourseWorkflowStatus.ARCHIVED) {
    return CourseWorkflowStatus.ARCHIVED;
  }
  return CourseWorkflowStatus.DRAFT;
}

export function assertPublishTransitionAllowed(status: CourseWorkflowStatus) {
  if (status === CourseWorkflowStatus.ARCHIVED) {
    throw new BadRequestException(
      'Archived courses cannot be published. Move to draft first.',
    );
  }
}

export function assertUniqueIds(ids: string[], label: string) {
  const unique = new Set(ids);
  if (unique.size !== ids.length) {
    throw new BadRequestException(
      `Duplicated ${label} ids detected in reorder payload.`,
    );
  }
}
