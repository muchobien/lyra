export interface ReadOnlyRequest {
  enabled: boolean;
}

export interface LastBackup {
  at: string;
  bytes: number;
  objects: number;
  pause_ms: number;
  repos: number;
}

export interface StatusView {
  /** null until the first backup. */
  last_backup: LastBackup;
  read_only: boolean;
}

export interface ErrorBody {
  error: string;
}

export interface RegistryCollected {
  blobs_after: number;
  blobs_before: number;
  bytes_freed: number;
  ms: number;
}

export interface StoredObject {
  kind: string;
  name: string;
  path: string;
  repo: string;
  sha256?: string;
  size?: number;
}

export interface StorageCheck {
  checked: number;
  missing: StoredObject[];
}

export interface Actor {
  agent?: string;
  session?: string;
  user: string;
  via: string;
}

export interface Event {
  action: string;
  actor: Actor;
  at: string;
  data: unknown;
  id: number;
  item?: number;
  repo?: string;
}

export interface Key {
  agent: string;
  created_at: string;
  fingerprint: string;
  id: number;
  public_key: string;
  signing: boolean;
  title: string;
  user: string;
}

export interface CreateKeyRequest {
  agent?: string;
  /** One OpenSSH public key line */
  public_key: string;
  /** Must be true: only signing keys are supported */
  signing: boolean;
  title?: string;
}

export interface DeletedID {
  deleted: number;
}

export interface MarkdownRequest {
  body: string;
}

export interface RenderedMarkdown {
  html: string;
}

export interface MeView {
  actor: Actor;
  repos: string[];
  scope: string;
}

export interface Repo {
  created_at: string;
  created_by: string;
  description: string;
  name: string;
  workflows: boolean;
}

export interface OwnerGroup {
  created_at: string;
  description: string;
  name: string;
  repos: Repo[];
  user: string;
}

export interface CreateOwnerRequest {
  description?: string;
  name: string;
}

export interface OwnerWrite {
  created_at: string;
  description: string;
  event_id: number;
  name: string;
  user: string;
}

export interface DeletedWithEvent {
  deleted: string;
  event_id: number;
}

export interface Ref {
  name: string;
  sha: string;
}

export interface RepoView {
  branches: Ref[];
  clone_url: string;
  created_at: string;
  created_by: string;
  default_branch: string;
  description: string;
  name: string;
  /** Open issues. */
  open_issues: number;
  /** Open pull requests. */
  open_pulls: number;
  workflows: boolean;
}

export interface SetUpstreamRequest {
  /** Promoted commits' email, verified on GitHub; kept when omitted. */
  email?: string;
  /**
     * Minutes between automatic syncs; 0 is off.
     * @minimum 0
     */
  sync_interval?: number;
  /** GitHub token for contents and pull requests; kept when omitted. */
  token?: string;
  /** Branches besides the default branch that sync updates. */
  tracked?: string[];
  /** The GitHub repository, such as https://github.com/acme/api. */
  url: string;
}

export interface CreateRepoRequest {
  description?: string;
  /** owner/name */
  name: string;
  /** Import from GitHub: set this upstream and sync. */
  upstream?: SetUpstreamRequest;
}

export interface DeletedName {
  deleted: string;
}

export interface EditRepoRequest {
  /** Whether the repository queues Actions runs. */
  workflows?: boolean;
}

export interface Attachment {
  content_type: string;
  created_at: string;
  id: number;
  name: string;
  sha256: string;
  size: number;
  uploader: Actor;
  url: string;
}

export interface BlameCommit {
  author: string;
  date: string;
  sha: string;
  summary: string;
}

export interface BlameRange {
  commit: BlameCommit;
  /** Highlighted HTML, one entry per line. */
  lines: string[];
  /** Line number of the range's first line. */
  start: number;
  /** The same lines as plain text. */
  text: string[];
}

export interface BlameResponse {
  binary: boolean;
  path: string;
  ranges: BlameRange[];
}

export interface BlobResponse {
  binary: boolean;
  code: string;
  /** Rendered HTML for Markdown files; empty otherwise. */
  markdown: string;
  path: string;
  size: number;
}

export interface Person {
  date: string;
  email: string;
  name: string;
}

export interface Signature {
  fingerprint?: string;
  key_agent?: string;
  key_id?: number;
  key_user?: string;
  status: string;
}

export interface Commit {
  author: Person;
  body: string;
  committer: Person;
  parents: string[];
  sha: string;
  signature: Signature;
  subject: string;
}

export interface BranchView {
  /** Commits on the branch that aren't on the default branch. */
  ahead: number;
  /** Commits on the default branch that aren't on the branch. */
  behind: number;
  commit: Commit;
  default: boolean;
  name: string;
  /** A branch rule forbids deleting it. */
  protected: boolean;
}

export interface Check {
  event: string;
  job_id: number;
  name: string;
  run: number;
  status: string;
  workflow: string;
}

export interface Checks {
  jobs: Check[];
  sha: string;
  state: string;
}

export interface Comment {
  author: Actor;
  body: string;
  commit_sha?: string;
  created_at: string;
  id: number;
  line?: number;
  outdated?: boolean;
  path?: string;
  review_id?: number;
  side?: string;
}

export interface DiffLine {
  comments: Comment[];
  html: string;
  kind: string;
  new: number;
  old: number;
  text: string;
}

export interface DiffFile {
  binary: boolean;
  lines: DiffLine[];
  old_path: string;
  path: string;
}

export interface CommitWorkspace {
  checks: Checks;
  commit: Commit;
  files: DiffFile[];
}

export interface FileChange {
  additions: number;
  binary?: boolean;
  deletions: number;
  old_path?: string;
  path: string;
  status: string;
}

export interface CompareView {
  base_sha: string;
  /** Commits on head that aren't on base, newest first, at most 250. */
  commits: Commit[];
  /** Files head changed since the merge base, or base without one. */
  files: FileChange[];
  head_sha: string;
  /** Empty when the two refs share no history. */
  merge_base: string;
}

export interface CompareWorkspace {
  base_sha: string;
  /** Commits on head that aren't on base, newest first, at most 250. */
  commits: Commit[];
  /** Changes on head since the merge base, or since base without one. */
  files: DiffFile[];
  head_sha: string;
  /** Empty when the two refs share no history. */
  merge_base: string;
}

export interface Image {
  digest: string;
  media_type: string;
  name: string;
  pushed_at: string;
  pusher: Actor;
  reference?: string;
  repo: string;
  tag: string;
}

export interface Item {
  assignees: string[];
  author: Actor;
  body: string;
  /** @nullable */
  closed_at: string | null;
  comment_count: number;
  created_at: string;
  kind: string;
  labels: string[];
  number: number;
  repo: string;
  state: string;
  title: string;
  updated_at: string;
}

export interface CreateIssueRequest {
  /** Logins or agent names; @me is the caller. */
  assignees?: string[];
  body?: string;
  /** Labels must exist. */
  labels?: string[];
  title: string;
}

export interface ItemWrite {
  assignees: string[];
  author: Actor;
  body: string;
  /** @nullable */
  closed_at: string | null;
  comment_count: number;
  created_at: string;
  event_id?: number;
  kind: string;
  labels: string[];
  number: number;
  repo: string;
  state: string;
  title: string;
  updated_at: string;
}

export interface ItemView {
  assignees: string[];
  author: Actor;
  body: string;
  /** @nullable */
  closed_at: string | null;
  comment_count: number;
  comments: Comment[];
  created_at: string;
  kind: string;
  labels: string[];
  number: number;
  repo: string;
  state: string;
  title: string;
  updated_at: string;
}

/**
 * @nullable
 */
export type EditItemRequestState = typeof EditItemRequestState[keyof typeof EditItemRequestState] | null;


export const EditItemRequestState = {
  open: 'open',
  closed: 'closed',
} as const;

export interface EditItemRequest {
  add_assignees?: string[];
  add_labels?: string[];
  /** @nullable */
  body?: string | null;
  remove_assignees?: string[];
  remove_labels?: string[];
  /** @nullable */
  state?: EditItemRequestState;
  /** @nullable */
  title?: string | null;
}

/**
 * new is the head version, old the base version.
 */
export type CommentRequestSide = typeof CommentRequestSide[keyof typeof CommentRequestSide];


export const CommentRequestSide = {
  new: 'new',
  old: 'old',
} as const;

export interface CommentRequest {
  body: string;
  /** Reject a line comment if the pull request changed from this head. */
  head_sha?: string;
  /** Pull requests only: a line of path in the diff. */
  line?: number;
  /** Pull requests only: a file in the diff. */
  path?: string;
  /** new is the head version, old the base version. */
  side?: CommentRequestSide;
}

export interface CommentWrite {
  author: Actor;
  body: string;
  commit_sha?: string;
  created_at: string;
  event_id: number;
  id: number;
  line?: number;
  outdated?: boolean;
  path?: string;
  review_id?: number;
  side?: string;
}

export interface RenderedComment {
  author: Actor;
  body: string;
  commit_sha?: string;
  created_at: string;
  html: string;
  id: number;
  line?: number;
  outdated?: boolean;
  path?: string;
  review_id?: number;
  side?: string;
}

export interface MergePlan {
  base_sha: string;
  blocked: string[];
  conflicts: string[];
  fast_forward: boolean;
  head_sha: string;
  /** The commit the pull request's changes are counted from. */
  merge_base: string;
  methods: string[];
}

export interface Pull {
  assignees: string[];
  author: Actor;
  base: string;
  base_sha: string;
  body: string;
  /** @nullable */
  closed_at: string | null;
  comment_count: number;
  /** Head and base conflicted after the last push to either. */
  conflicted: boolean;
  created_at: string;
  /** Head of the merged pull request it was stacked on. */
  fork_sha?: string;
  head: string;
  head_sha: string;
  kind: string;
  labels: string[];
  merge_sha?: string;
  /** @nullable */
  merged_at: string | null;
  number: number;
  repo: string;
  state: string;
  title: string;
  updated_at: string;
}

export interface RenderedReview {
  author: Actor;
  body: string;
  comments: Comment[];
  commit_sha: string;
  created_at: string;
  html: string;
  id: number;
  state: string;
}

export interface StackPull {
  base: string;
  /** Why it can't be merged into its base now. */
  blocked: string[];
  /** State of the checks on the head commit. */
  checks: string;
  /** Files that conflict with its base. */
  conflicts: string[];
  head: string;
  head_sha: string;
  number: number;
  title: string;
}

export interface ItemWorkspace {
  can_write: boolean;
  checks: Checks | null;
  comments: RenderedComment[];
  /** Commits the pull request adds, up to 250. */
  commits: number;
  /** Files the pull request changes. */
  files: number;
  html: string;
  is_author: boolean;
  item: Item;
  merge: MergePlan | null;
  merge_error: string;
  pull: Pull | null;
  reviews: RenderedReview[];
  stack: StackPull[];
}

export interface Label {
  color: string;
  description: string;
  id: number;
  name: string;
  repo: string;
}

export interface CreateLabelRequest {
  /** Hex without #, such as d73a4a. */
  color?: string;
  description?: string;
  name: string;
}

export interface LabelWrite {
  color: string;
  description: string;
  event_id: number;
  id: number;
  name: string;
  repo: string;
}

export interface Promotion {
  /** Logins assigned to the GitHub pull request; @me is the token's user. */
  assignees: string[];
  author: Actor;
  /** The GitHub branch the GitHub pull request targets. */
  base: string;
  base_sha: string;
  body: string;
  /** The commit pushed to GitHub. */
  commit_sha: string;
  created_at: string;
  draft: boolean;
  error: string;
  github_pull: number;
  github_url: string;
  id: number;
  /** Labels added to the GitHub pull request. */
  labels: string[];
  /** rebase, squash or branch. */
  mode: string;
  /** The Lyra pull request promoted; 0 for a branch. */
  pull: number;
  repo: string;
  /** Logins asked to review the GitHub pull request. */
  reviewers: string[];
  /** The Lyra branch promoted. */
  source: string;
  source_sha: string;
  /** preview, prepared, pushed, opened, merged, closed or failed. */
  status: string;
  /** The GitHub branch pushed. */
  target: string;
  title: string;
  updated_at: string;
}

/**
 * Defaults to rebase; branch pushes as is.
 */
export type PromoteRequestMode = typeof PromoteRequestMode[keyof typeof PromoteRequestMode];


export const PromoteRequestMode = {
  rebase: 'rebase',
  squash: 'squash',
  branch: 'branch',
} as const;

export interface PromoteRequest {
  /** Logins to assign; @me is the token's user. */
  assignees?: string[];
  /** The Lyra branch the work is on; defaults to the PR's base. */
  base?: string;
  /** The GitHub pull request's description; defaults to the pull request's. */
  body?: string;
  /** A Lyra branch to promote instead of a pull request. */
  branch?: string;
  /** Return what would be pushed without pushing; needs only read access. */
  dry_run?: boolean;
  /** The source commit that was reviewed; required unless dry_run. */
  expect?: string;
  /** Labels to add to the GitHub pull request. */
  labels?: string[];
  /** Defaults to rebase; branch pushes as is. */
  mode?: PromoteRequestMode;
  /** The Lyra pull request to promote: its head, onto its base. */
  pull?: number;
  /** Open the GitHub pull request ready for review instead of as a draft. */
  ready?: boolean;
  /** Logins to request a review from. */
  reviewers?: string[];
  /** The GitHub branch to push; defaults to the branch's name. */
  target?: string;
  /** Defaults to the PR's title or the last subject. */
  title?: string;
}

export interface PromotedCommit {
  /** The commit pushed for it; empty when it changed nothing on GitHub's branch. */
  promoted: string;
  /** The Lyra commit. */
  sha: string;
  subject: string;
}

export interface PromotionResult {
  /** Logins assigned to the GitHub pull request; @me is the token's user. */
  assignees: string[];
  author: Actor;
  /** The GitHub branch the GitHub pull request targets. */
  base: string;
  base_sha: string;
  body: string;
  /** The commit pushed to GitHub. */
  commit_sha: string;
  commits: PromotedCommit[];
  created_at: string;
  draft: boolean;
  error: string;
  event_id: number;
  github_pull: number;
  github_url: string;
  id: number;
  /** Labels added to the GitHub pull request. */
  labels: string[];
  /** rebase, squash or branch. */
  mode: string;
  /** The Lyra pull request promoted; 0 for a branch. */
  pull: number;
  repo: string;
  /** Logins asked to review the GitHub pull request. */
  reviewers: string[];
  /** The Lyra branch promoted. */
  source: string;
  source_sha: string;
  /** preview, prepared, pushed, opened, merged, closed or failed. */
  status: string;
  /** The GitHub branch pushed. */
  target: string;
  title: string;
  updated_at: string;
}

export interface CreatePullRequest {
  assignees?: string[];
  /** Defaults to the default branch. */
  base?: string;
  body?: string;
  /** The branch to merge. */
  head: string;
  labels?: string[];
  title: string;
}

export interface PullWrite {
  actions?: string[];
  assignees: string[];
  author: Actor;
  base: string;
  base_sha: string;
  body: string;
  /** @nullable */
  closed_at: string | null;
  comment_count: number;
  /** Head and base conflicted after the last push to either. */
  conflicted: boolean;
  created_at: string;
  event_id?: number;
  /** Head of the merged pull request it was stacked on. */
  fork_sha?: string;
  head: string;
  head_sha: string;
  kind: string;
  labels: string[];
  merge_sha?: string;
  /** @nullable */
  merged_at: string | null;
  number: number;
  repo: string;
  state: string;
  title: string;
  updated_at: string;
}

export interface Review {
  author: Actor;
  body: string;
  comments: Comment[];
  commit_sha: string;
  created_at: string;
  id: number;
  state: string;
}

export interface PullView {
  assignees: string[];
  author: Actor;
  base: string;
  base_sha: string;
  body: string;
  checks: Checks;
  /** @nullable */
  closed_at: string | null;
  comment_count: number;
  comments: Comment[];
  /** Head and base conflicted after the last push to either. */
  conflicted: boolean;
  created_at: string;
  /** Head of the merged pull request it was stacked on. */
  fork_sha?: string;
  head: string;
  head_sha: string;
  kind: string;
  labels: string[];
  merge?: MergePlan;
  merge_error?: string;
  merge_sha?: string;
  /** @nullable */
  merged_at: string | null;
  number: number;
  repo: string;
  reviews: Review[];
  /** Open pull requests stacked with this one, bottom first. */
  stack: StackPull[];
  state: string;
  title: string;
  updated_at: string;
}

export type MergeRequestMethod = typeof MergeRequestMethod[keyof typeof MergeRequestMethod];


export const MergeRequestMethod = {
  squash: 'squash',
  ff: 'ff',
} as const;

export interface MergeRequest {
  delete_branch?: boolean;
  /** Refuse the merge unless the head branch is at this commit. */
  head_sha?: string;
  /** Squash commit body. */
  message?: string;
  method: MergeRequestMethod;
  /** Squash commit title; defaults to the title with (#number). */
  title?: string;
}

export interface PullPatch {
  files: DiffFile[];
  head_sha: string;
}

export type ReviewRequestState = typeof ReviewRequestState[keyof typeof ReviewRequestState];


export const ReviewRequestState = {
  approve: 'approve',
  request_changes: 'request_changes',
  comment: 'comment',
} as const;

export interface LineComment {
  body: string;
  commit_sha?: string;
  line?: number;
  path?: string;
  side?: string;
}

export interface ReviewRequest {
  body?: string;
  /** Line comments on lines in the diff. */
  comments?: LineComment[];
  /** Reject a review of a changed head. */
  head_sha?: string;
  state: ReviewRequestState;
}

export interface ReviewWrite {
  author: Actor;
  body: string;
  comments: Comment[];
  commit_sha: string;
  created_at: string;
  event_id: number;
  id: number;
  state: string;
}

export interface StackMergeRequest {
  /** Delete each merged head branch. */
  delete_branch?: boolean;
  /** Refuse the merge unless the top head branch is at this commit. */
  head_sha?: string;
}

export interface StackMergeResult {
  event_id: number;
  /** The merged pull requests, bottom first. */
  pulls: Pull[];
}

export interface Asset {
  content_type: string;
  created_at: string;
  download_url?: string;
  id: number;
  name: string;
  sha256: string;
  size: number;
  uploader: Actor;
}

export interface Release {
  assets: Asset[];
  author: Actor;
  commit: string;
  created_at: string;
  draft: boolean;
  id: number;
  images?: Image[];
  notes: string;
  prerelease: boolean;
  /** @nullable */
  published_at: string | null;
  repo: string;
  tag: string;
  target: string;
  title: string;
}

export interface CreateReleaseRequest {
  draft?: boolean;
  /** List the pull requests merged since the last release. */
  generate_notes?: boolean;
  notes?: string;
  prerelease?: boolean;
  tag: string;
  /** Branch or commit to tag; defaults to the default branch. */
  target?: string;
  /** Defaults to the tag. */
  title?: string;
}

export interface ReleaseWrite {
  actions?: string[];
  assets: Asset[];
  author: Actor;
  commit: string;
  created_at: string;
  draft: boolean;
  event_id: number;
  id: number;
  images?: Image[];
  notes: string;
  prerelease: boolean;
  /** @nullable */
  published_at: string | null;
  repo: string;
  tag: string;
  target: string;
  title: string;
}

export interface NotePull {
  author: string;
  number: number;
  title: string;
}

export interface ReleaseNotes {
  notes: string;
  previous_tag: string;
  pulls: NotePull[];
}

export interface ReleaseDeleted {
  deleted: string;
  event_id: number;
  tag_deleted: boolean;
}

export interface EditReleaseRequest {
  /**
     * false publishes a draft.
     * @nullable
     */
  draft?: boolean | null;
  /** @nullable */
  notes?: string | null;
  /** @nullable */
  prerelease?: boolean | null;
  /**
     * Drafts only.
     * @nullable
     */
  target?: string | null;
  /** @nullable */
  title?: string | null;
}

export interface AssetWrite {
  content_type: string;
  created_at: string;
  download_url?: string;
  event_id: number;
  id: number;
  name: string;
  sha256: string;
  size: number;
  uploader: Actor;
}

export interface Rule {
  allow_deletion: boolean;
  allow_force_push: boolean;
  created_at: string;
  id: number;
  merge_methods: string[];
  pattern: string;
  repo: string;
  require_approval: boolean;
  require_checks: boolean;
  require_signed: boolean;
}

export type SetRuleRequestMergeMethodsItem = typeof SetRuleRequestMergeMethodsItem[keyof typeof SetRuleRequestMergeMethodsItem];


export const SetRuleRequestMergeMethodsItem = {
  ff: 'ff',
  squash: 'squash',
} as const;

export interface SetRuleRequest {
  allow_deletion?: boolean;
  allow_force_push?: boolean;
  /** Defaults to both. */
  merge_methods?: SetRuleRequestMergeMethodsItem[];
  /** A branch name or glob, such as main or release/*. */
  pattern: string;
  require_approval?: boolean;
  require_checks?: boolean;
  require_signed?: boolean;
}

export interface RuleWrite {
  allow_deletion: boolean;
  allow_force_push: boolean;
  created_at: string;
  event_id: number;
  id: number;
  merge_methods: string[];
  pattern: string;
  repo: string;
  require_approval: boolean;
  require_checks: boolean;
  require_signed: boolean;
}

export interface TaskStep {
  id: number;
  log_index: number;
  log_length: number;
  name: string;
  result: string;
  started_at?: string;
  stopped_at?: string;
}

export type JobOutputs = {[key: string]: string};

export interface Job {
  attempt: number;
  id: number;
  key: string;
  name: string;
  needs: string[];
  outputs: JobOutputs;
  runs_on: string[];
  /** @nullable */
  started_at: string | null;
  status: string;
  steps: TaskStep[];
  /** @nullable */
  stopped_at: string | null;
  task_id?: number;
}

export interface Run {
  author: Actor;
  base_ref?: string;
  created_at: string;
  event: string;
  head_ref?: string;
  id: number;
  jobs?: Job[];
  name: string;
  number: number;
  pull?: number;
  ref: string;
  repo: string;
  sha: string;
  /** @nullable */
  started_at: string | null;
  status: string;
  /** @nullable */
  stopped_at: string | null;
  title: string;
  workflow: string;
}

export interface Artifact {
  created_at: string;
  /** @nullable */
  expires_at: string | null;
  id: number;
  job_id: number;
  name: string;
  sha256: string;
  size: number;
}

export interface RunCancelled {
  cancelled: number;
  event_id: number;
}

export interface RunWrite {
  author: Actor;
  base_ref?: string;
  created_at: string;
  event: string;
  event_id: number;
  head_ref?: string;
  id: number;
  jobs?: Job[];
  name: string;
  number: number;
  pull?: number;
  ref: string;
  repo: string;
  sha: string;
  /** @nullable */
  started_at: string | null;
  status: string;
  /** @nullable */
  stopped_at: string | null;
  title: string;
  workflow: string;
}

export interface Secret {
  name: string;
  updated_at: string;
  user: string;
}

export interface ValueRequest {
  value: string;
}

export interface SecretSet {
  event_id: number;
  name: string;
}

export interface Tag {
  annotated: boolean;
  message?: string;
  name: string;
  signature: Signature;
  tagger?: Person;
  target: string;
}

export interface Entry {
  mode: string;
  name: string;
  sha: string;
  size: number;
  type: string;
}

export interface TreeResponse {
  empty: boolean;
  entries: Entry[];
  last: Commit | null;
  path: string;
  readme: string;
  ref: string;
  sha: string;
}

export interface TrackedBranch {
  /** Commits on the Lyra branch that the GitHub branch doesn't have. */
  ahead: number;
  /** Commits on the GitHub branch that the Lyra branch doesn't have. */
  behind: number;
  branch: string;
  /** The Lyra branch's commit; empty when it doesn't exist. */
  local: string;
  /** The GitHub branch's commit at the last sync; empty when it doesn't exist. */
  upstream: string;
}

export interface Signer {
  /** The address promoted commits use; the login's noreply address unless set. */
  email: string;
  /** The signing key's id on GitHub; 0 when Lyra couldn't add it. */
  github_key_id: number;
  /** The token owner's GitHub login; empty when the token can't read it. */
  login: string;
  name: string;
  /** The key Lyra signs promoted commits with. */
  public_key: string;
}

export interface UpstreamView {
  branches: TrackedBranch[];
  created_at: string;
  /** The upstream's default branch at the last sync. */
  default_branch: string;
  repo: string;
  /** The GitHub user promoted commits are committed and signed as. */
  signer: Signer;
  sync_error: string;
  /** Minutes between automatic syncs; 0 syncs only on request. */
  sync_interval: number;
  /** @nullable */
  synced_at: string | null;
  /** Branches besides the default branch that sync keeps up to date. */
  tracked: string[];
  url: string;
  user: string;
}

export interface UpstreamWrite {
  branches: TrackedBranch[];
  created_at: string;
  /** The upstream's default branch at the last sync. */
  default_branch: string;
  event_id: number;
  repo: string;
  /** The GitHub user promoted commits are committed and signed as. */
  signer: Signer;
  sync_error: string;
  /** Minutes between automatic syncs; 0 syncs only on request. */
  sync_interval: number;
  /** @nullable */
  synced_at: string | null;
  /** Branches besides the default branch that sync keeps up to date. */
  tracked: string[];
  url: string;
  user: string;
}

export interface SyncUpstreamRequest {
  /** Tracked branches to move to GitHub's commit even when diverged; admin. */
  reset?: string[];
}

export type BranchSyncResult = typeof BranchSyncResult[keyof typeof BranchSyncResult];


export const BranchSyncResult = {
  created: 'created',
  unchanged: 'unchanged',
  'fast-forwarded': 'fast-forwarded',
  followed: 'followed',
  reset: 'reset',
  diverged: 'diverged',
  gone: 'gone',
} as const;

export interface BranchSync {
  branch: string;
  local: string;
  /** The Lyra branch's commit before the sync, when the sync moved it. */
  previous?: string;
  result: BranchSyncResult;
  upstream: string;
}

export interface UpstreamSync {
  branches: BranchSync[];
  default_branch: string;
  event_id: number;
}

export interface Variable {
  name: string;
  updated_at: string;
  user: string;
  value: string;
}

export interface VariableSet {
  event_id: number;
  name: string;
  value: string;
}

export interface WorkflowInput {
  default: string;
  description: string;
  options: string[];
  required: boolean;
  type: string;
}

export type WorkflowWorkspaceInputs = {[key: string]: WorkflowInput};

export interface WorkflowWorkspace {
  dispatch: boolean;
  error?: string;
  inputs: WorkflowWorkspaceInputs;
  name: string;
  path: string;
}

export type DispatchRequestInputs = {[key: string]: string};

export interface DispatchRequest {
  inputs?: DispatchRequestInputs;
  /** Defaults to the default branch. */
  ref?: string;
  /** The workflow file name. */
  workflow: string;
}

export interface RunnerView {
  created_at: string;
  ephemeral: boolean;
  id: number;
  labels: string[];
  /** @nullable */
  last_seen_at: string | null;
  name: string;
  online: boolean;
  user: string;
  uuid: string;
  version: string;
}

export interface NameRequest {
  name: string;
}

export interface RunnerCreated {
  created_at: string;
  ephemeral: boolean;
  id: number;
  labels: string[];
  /** @nullable */
  last_seen_at: string | null;
  name: string;
  token: string;
  url: string;
  user: string;
  uuid: string;
  version: string;
}

export interface RunnerToken {
  created_at: string;
  id: number;
  name: string;
  prefix: string;
  user: string;
}

export interface RunnerTokenCreated {
  created_at: string;
  event_id: number;
  id: number;
  name: string;
  prefix: string;
  secret: string;
  url: string;
  user: string;
}

export interface DeletedIDWithEvent {
  deleted: number;
  event_id: number;
}

export interface SigningKeyView {
  allowed_signers: string;
  fingerprint: string;
  public_key: string;
}

export interface Token {
  created_at: string;
  /** @nullable */
  expires_at: string | null;
  id: number;
  /** @nullable */
  last_used_at: string | null;
  name: string;
  prefix: string;
  repos: string[];
  scope: string;
  user: string;
}

export type CreateTokenRequestScope = typeof CreateTokenRequestScope[keyof typeof CreateTokenRequestScope];


export const CreateTokenRequestScope = {
  read: 'read',
  write: 'write',
  admin: 'admin',
} as const;

export interface CreateTokenRequest {
  /** A Go duration, such as 720h */
  expires_in?: string;
  name: string;
  /** owner/repo or owner/*; empty means unrestricted */
  repos?: string[];
  scope: CreateTokenRequestScope;
}

export interface TokenCreated {
  secret: string;
  token: Token;
}

export interface RevokedID {
  revoked: number;
}

export type ListEventsParams = {
  repo?: string;
  /** 1 to 1000; defaults to 50. */
  limit?: number;
};

export type UploadAttachmentParams = {
  /** File name, shown in the attachment's URL. */
  name: string;
};

export type GetRepositoryBlameParams = {
  /** Branch, tag, or commit; defaults to the repository's default branch. */
  ref?: string;
  /** Path relative to the repository root. */
  path?: string;
};

export type GetRepositoryBlobParams = {
  /** Branch, tag, or commit; defaults to the repository's default branch. */
  ref?: string;
  /** Path relative to the repository root. */
  path?: string;
};

export type DeleteBranchParams = {
  /** The branch name, such as feature/login. */
  name: string;
};

export type ListCommitsParams = {
  /** Defaults to the default branch. */
  ref?: string;
  /** 1 to 500; defaults to 30. */
  limit?: number;
};

export type CompareRefsParams = {
  /** Branch, tag, or commit to compare against; defaults to the default branch. */
  base?: string;
  /** Branch, tag, or commit with the changes. */
  head: string;
};

export type GetCompareDiffParams = {
  /** Branch, tag, or commit to compare against; defaults to the default branch. */
  base?: string;
  /** Branch, tag, or commit with the changes. */
  head: string;
};

export type GetCompareWorkspaceParams = {
  /** Branch, tag, or commit to compare against; defaults to the default branch. */
  base?: string;
  /** Branch, tag, or commit with the changes. */
  head: string;
};

export type ListRepositoryFilesParams = {
  /** Branch, tag, or commit; defaults to the repository's default branch. */
  ref?: string;
  /** Path relative to the repository root. */
  path?: string;
};

export type ListIssuesParams = {
  /** open (default), closed or all; merged too for pull requests. */
  state?: string;
  /** Items carrying every one of these labels. */
  label?: string[];
  /** Items assigned to every one of these names; @me is the caller. */
  assignee?: string[];
  /** Defaults to 100. */
  limit?: number;
  /** Search the title or an exact issue/pull request number. */
  q?: string;
  /** Pull requests from this branch; ignored for issues. */
  head?: string;
  /** Pull requests into this branch; ignored for issues. */
  base?: string;
};

export type ListPullsParams = {
  /** open (default), closed or all; merged too for pull requests. */
  state?: string;
  /** Items carrying every one of these labels. */
  label?: string[];
  /** Items assigned to every one of these names; @me is the caller. */
  assignee?: string[];
  /** Defaults to 100. */
  limit?: number;
  /** Search the title or an exact issue/pull request number. */
  q?: string;
  /** Pull requests from this branch; ignored for issues. */
  head?: string;
  /** Pull requests into this branch; ignored for issues. */
  base?: string;
};

export type GetRepositoryRawFileParams = {
  /** Branch, tag, or commit; defaults to the repository's default branch. */
  ref?: string;
  /** Path relative to the repository root. */
  path?: string;
};

export type PreviewReleaseNotesParams = {
  tag?: string;
  /** Used when the tag doesn't exist; defaults to the default branch. */
  target?: string;
  prerelease?: boolean;
};

export type DeleteReleaseParams = {
  /** Delete the tag too. */
  cleanup_tag?: boolean;
};

export type UploadAssetParams = {
  name: string;
  /** Replace an asset with the same name. */
  clobber?: boolean;
};

export type DeleteRuleParams = {
  pattern: string;
};

export type ListRunsParams = {
  /** 1 to 1000; defaults to 30. */
  limit?: number;
};

export type GetJobLogsParams = {
  /** The first line to return. */
  offset?: number;
  /** Prefix each line with the RFC 3339 time it was logged and a space. */
  timestamps?: boolean;
};

export type RerunRunParams = {
  /** Rerun only the jobs that didn't succeed, and the jobs that need them. */
  failed?: boolean;
};

export type GetRepositoryTreeParams = {
  /** Branch, tag, or commit; defaults to the repository's default branch. */
  ref?: string;
  /** Path relative to the repository root. */
  path?: string;
};

export type ListWorkflowsParams = {
  /** Branch, tag, or commit; defaults to the repository's default branch. */
  ref?: string;
  /** Path relative to the repository root. */
  path?: string;
};

