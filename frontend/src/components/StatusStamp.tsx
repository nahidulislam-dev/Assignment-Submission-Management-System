import type { AssignmentStatus, SubmissionStatus } from "@/lib/types";

const ASSIGNMENT_LABEL: Record<AssignmentStatus, string> = {
  Draft: "Draft",
  Published: "Published",
};

const ASSIGNMENT_CLASS: Record<AssignmentStatus, string> = {
  Draft: "stamp-draft",
  Published: "stamp-published",
};

const SUBMISSION_LABEL: Record<SubmissionStatus, string> = {
  Submitted: "Submitted",
  Late: "Late",
  UnderReview: "Under review",
  ReturnedForRevision: "Returned",
  Graded: "Graded",
};

const SUBMISSION_CLASS: Record<SubmissionStatus, string> = {
  Submitted: "stamp-published",
  Late: "stamp-late",
  UnderReview: "stamp-review",
  ReturnedForRevision: "stamp-late",
  Graded: "stamp-graded",
};

export function AssignmentStamp({ status }: { status: AssignmentStatus }) {
  return (
    <span className={`stamp ${ASSIGNMENT_CLASS[status]}`}>
      {ASSIGNMENT_LABEL[status]}
    </span>
  );
}

export function SubmissionStamp({ status }: { status: SubmissionStatus }) {
  return (
    <span className={`stamp ${SUBMISSION_CLASS[status]}`}>
      {SUBMISSION_LABEL[status]}
    </span>
  );
}
