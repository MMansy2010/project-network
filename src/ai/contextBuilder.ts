import type { Project } from '../types';
import type { AIContextCategories as AIContextCategoriesMap } from './types';

export const DEFAULT_CONTEXT_CATEGORIES: AIContextCategoriesMap = {
  description: true,
  milestones: true,
  feedback: true,
  revisions: true,
};

export function getEnabledCategoryLabels(categories: AIContextCategoriesMap): (keyof AIContextCategoriesMap)[] {
  return (Object.keys(categories) as (keyof AIContextCategoriesMap)[]).filter(
    (k) => categories[k]
  );
}

/**
 * Builds a read-only text snapshot of a project strictly from user-approved categories.
 * Returns null if permission is not granted or no categories are enabled.
 */
export function buildProjectContext(
  project: Project | undefined,
  granted: boolean,
  categories: AIContextCategoriesMap
): string | null {
  if (!project || !granted) return null;

  const parts: string[] = [
    `Project Title: ${project.title}`,
    `Author: ${project.authorName} (${project.authorHandle}@${project.authorInstance})`,
    `Current Version: ${project.currentVersion} | Discipline: ${project.category}`,
  ];

  if (categories.description) {
    parts.push(`Tagline: ${project.tagline}`);
    parts.push(`Description: ${project.description}`);
    parts.push(`Tags: ${project.tags.join(', ')}`);
  }

  if (categories.milestones && project.milestones.length > 0) {
    parts.push('\nMilestones:');
    for (const m of project.milestones) {
      parts.push(`- ${m.version} [${m.stage}] "${m.title}": ${m.summary}`);
      if (m.feedbackQuestion) {
        parts.push(`  Review Question: ${m.feedbackQuestion}`);
      }
      if (m.feedbackConstraints) {
        parts.push(`  Constraints: ${m.feedbackConstraints}`);
      }
    }
  }

  if (categories.feedback) {
    const feedbackLines: string[] = [];
    for (const m of project.milestones) {
      for (const c of m.comments) {
        const statusLabel = c.incorporatedInVersion
          ? `${c.status} (${c.incorporatedInVersion})`
          : c.status;
        const bodyText = c.structured
          ? [
              c.structured.worksWell ? `Works well: ${c.structured.worksWell}` : '',
              c.structured.couldImprove ? `Could improve: ${c.structured.couldImprove}` : '',
              c.structured.nextStep ? `Next step: ${c.structured.nextStep}` : '',
            ]
              .filter(Boolean)
              .join(' | ')
          : c.body;
        feedbackLines.push(
          `- On ${m.version} by ${c.authorName} [${c.category}, status: ${statusLabel}]: ${bodyText}`
        );
        if (c.status === 'not-adopted' && c.statusNote) {
          feedbackLines.push(`  Creator note: ${c.statusNote}`);
        }
      }
    }
    if (feedbackLines.length > 0) {
      parts.push('\nPeer Feedback:');
      parts.push(...feedbackLines);
    }
  }

  if (categories.revisions) {
    const revLines: string[] = [];
    for (const m of project.milestones) {
      if (m.stage === 'revised' || m.whatChanged?.length || m.whatWasLearned) {
        revLines.push(`- Revision ${m.version}${m.revisionOfVersion ? ` (from ${m.revisionOfVersion})` : ''}:`);
        if (m.whatChanged?.length) {
          revLines.push(`  What changed: ${m.whatChanged.join('; ')}`);
        }
        if (m.whatWasLearned) {
          revLines.push(`  What was learned: ${m.whatWasLearned}`);
        }
      }
    }
    if (revLines.length > 0) {
      parts.push('\nRevisions & Learning Notes:');
      parts.push(...revLines);
    }
  }

  return parts.join('\n');
}
