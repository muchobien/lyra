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
  chat?: string;
  machine?: string;
  session?: string;
  user: string;
  via: string;
}

export interface ArtifactVersion {
  /** The commit the version was made for, or empty. */
  commit: string;
  created_at: string;
  files: number;
  id: string;
  note: string;
  number: number;
  publisher: Actor;
  size: number;
  /** Always serves this version. */
  url: string;
}

export interface Artifact {
  created_at: string;
  /** Whether the artifact keeps documents. */
  database: boolean;
  description: string;
  id: string;
  /** Its page in Lyra, with its comments. */
  lyra_url: string;
  /** Identifies the artifact within its pull request. */
  name: string;
  pinned: boolean;
  /** Pull request number, or 0. */
  pull: number;
  /** Empty when the artifact belongs to no repository. */
  repo: string;
  title: string;
  updated_at: string;
  /** Serves the latest version. */
  url: string;
  /** Newest first. */
  versions: ArtifactVersion[];
}

export interface ArtifactWrite {
  created_at: string;
  /** Whether the artifact keeps documents. */
  database: boolean;
  description: string;
  event_id: number;
  id: string;
  /** Its page in Lyra, with its comments. */
  lyra_url: string;
  /** Identifies the artifact within its pull request. */
  name: string;
  pinned: boolean;
  /** Pull request number, or 0. */
  pull: number;
  /** Empty when the artifact belongs to no repository. */
  repo: string;
  title: string;
  updated_at: string;
  /** Serves the latest version. */
  url: string;
  /** Newest first. */
  versions: ArtifactVersion[];
}

export interface DeletedWithEvent {
  deleted: string;
  event_id: number;
}

export interface EditArtifactRequest {
  /**
     * Turning it off keeps the documents, out of reach.
     * @nullable
     */
  database?: boolean | null;
  /** @nullable */
  description?: string | null;
  /**
     * Pinned artifacts are listed first.
     * @nullable
     */
  pinned?: boolean | null;
  /** @nullable */
  title?: string | null;
}

export interface ArtifactMessage {
  chat: string;
  created_at: string;
  expires_at: string;
  id: number;
  machine: string;
  /** Why it failed. */
  reason: string;
  /** waiting, sent, failed or expired */
  state: string;
}

export interface ArtifactComment {
  author: Actor;
  body: string;
  created_at: string;
  id: number;
  /** Set once it was sent to the artifact's chat. */
  message?: ArtifactMessage;
  /** Number of the version it is about. */
  version: number;
  /** Tells versions apart when a deleted one's number is used again. */
  version_id: string;
}

export interface ArtifactCommentRequest {
  /**
     * Markdown.
     * @maxLength 10000
     */
  body: string;
  /**
     * Version it is about; defaults to the latest.
     * @minimum 1
     */
  version?: number;
}

export interface ArtifactCommentWrite {
  author: Actor;
  body: string;
  created_at: string;
  event_id: number;
  id: number;
  /** Set once it was sent to the artifact's chat. */
  message?: ArtifactMessage;
  /** Number of the version it is about. */
  version: number;
  /** Tells versions apart when a deleted one's number is used again. */
  version_id: string;
}

export type ArtifactDocumentData = {[key: string]: unknown};

export interface ArtifactDocument {
  collection: string;
  created_at: string;
  data: ArtifactDocumentData;
  id: string;
  /** Grows with each write to the artifact's database. */
  revision: number;
  updated_at: string;
  /** Who wrote it last. */
  writer: Actor;
}

export interface DeletedName {
  deleted: string;
}

export type DocumentRequestData = {[key: string]: unknown};

export interface DocumentRequest {
  data: DocumentRequestData;
  /**
     * Write only over this one; 0 creates.
     * @minimum 0
     * @nullable
     */
  revision?: number | null;
}

export interface SignedRequest {
  /** The signature of a passkey, as the browser's JSON. */
  credential: unknown;
}

export interface AnswerMessageRequest {
  /** @minimum 1 */
  id: number;
  /** Why it couldn't be sent; at most 1 KiB. */
  reason?: string;
}

export interface ArtifactMessageTerms {
  /**
     * Text of a new comment, in Markdown.
     * @maxLength 10000
     */
  body?: string;
  /**
     * The chat that published the latest version.
     * @minLength 1
     */
  chat: string;
  /**
     * A comment of the caller to send, instead of a new one.
     * @minimum 1
     */
  comment?: number;
  /**
     * Version the new comment is about; needed with body.
     * @minimum 1
     */
  version?: number;
}

export interface PasskeyOptions {
  /** In the form PublicKeyCredential.parse…OptionsFromJSON reads. */
  public_key: unknown;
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

export interface AgentModel {
  /**
     * The reasoning efforts it takes.
     * @items.pattern ^[a-z]+$
     */
  efforts: string[];
  /**
     * @maxLength 100
     * @pattern ^[A-Za-z0-9]
     */
  id: string;
  /** @maxLength 100 */
  label: string;
}

export interface MachineAgent {
  models: AgentModel[];
  /**
     * @maxLength 50
     * @pattern ^[a-z0-9]
     */
  name: string;
}

export interface MachineRepo {
  /**
     * The name a task's repo: line uses for it.
     * @maxLength 200
     */
  checkout: string;
  /**
     * The repository on Lyra, as owner/name.
     * @maxLength 200
     */
  repo: string;
}

export interface Machine {
  /** The agents it can start, and their models. */
  agents: MachineAgent[];
  /** The repository whose issues it starts, as owner/name. */
  inbox: string;
  name: string;
  /** The repositories it has a checkout of. */
  repos: MachineRepo[];
  /** When it last reported. */
  seen_at: string;
}

export interface ReportMachineRequest {
  /** @maxItems 50 */
  agents: MachineAgent[];
  /**
     * The repository whose issues it starts.
     * @maxLength 200
     */
  inbox: string;
  /** @maxItems 1000 */
  repos: MachineRepo[];
}

export interface ChatReport {
  /**
     * @minLength 1
     * @maxLength 200
     */
  id: string;
  /**
     * The last thing its agent said.
     * @maxLength 1000
     */
  message: string;
  /**
     * working, waiting, done or gone
     * @pattern ^(working|waiting|done|gone)$
     */
  state: string;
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

export interface Passkey {
  created_at: string;
  id: number;
  name: string;
  /** @nullable */
  used_at: string | null;
}

export interface AddPasskeyRequest {
  /** The credential the browser created, as JSON. */
  credential: unknown;
  name: string;
}

export interface ChallengePasskeyRequest {
  /**
     * The passkey to remove; without it, to add one.
     * @minimum 1
     */
  remove?: number;
}

export interface BeginPasskeyRequest {
  /** The signature of an existing passkey. */
  credential?: unknown;
}

export interface PushDevice {
  created_at: string;
  endpoint: string;
  /** Why the last notification failed; empty when it was sent. */
  error: string;
  events: string[];
  id: number;
  name: string;
  repos: string[];
  /**
     * When a notification last reached the push service.
     * @nullable
     */
  sent_at: string | null;
}

export type SavePushDeviceRequestEventsItem = typeof SavePushDeviceRequestEventsItem[keyof typeof SavePushDeviceRequestEventsItem];


export const SavePushDeviceRequestEventsItem = {
  assigned: 'assigned',
  stale: 'stale',
  finished: 'finished',
} as const;

export interface SavePushDeviceRequest {
  /** The subscription's auth secret, in base64url. */
  auth: string;
  /** The push subscription's endpoint. */
  endpoint: string;
  /** @minItems 1 */
  events: SavePushDeviceRequestEventsItem[];
  name: string;
  /** The subscription's p256dh key, in base64url. */
  p256dh: string;
  /**
     * owner/repo or owner/*
     * @minItems 1
     */
  repos: string[];
}

export interface PushKey {
  /** The applicationServerKey a browser subscribes with. */
  public_key: string;
}

export interface RepoSummary {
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
  /**
     * Minutes between automatic syncs; 0 is off.
     * @minimum 0
     */
  sync_interval?: number;
  /** A public GitHub repository, such as https://github.com/actions/checkout. */
  url: string;
}

export interface CreateRepoRequest {
  description?: string;
  /** owner/name */
  name: string;
  /** Mirror GitHub: set this upstream and sync. */
  upstream?: SetUpstreamRequest;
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

export interface Claim {
  claimed_at: string;
  expires_at: string;
  holder: Actor;
  note: string;
  renewed_at: string;
  state: string;
}

export interface Message {
  body: string;
  chat: string;
  created_at: string;
  expires_at: string;
  id: number;
  /** message or stop on an issue, review on a pull request */
  kind: string;
  machine: string;
  /** Why it failed. */
  reason: string;
  /** The review it is about, on a pull request. */
  review?: number;
  /** waiting, sent, failed or expired */
  state: string;
}

export interface Start {
  /** The agent to start; without it, the machine's default. */
  agent?: string;
  created_at: string;
  effort?: string;
  expires_at: string;
  id: number;
  machine: string;
  model?: string;
  /** Why it failed. */
  reason: string;
  /** waiting, expired or failed */
  state: string;
}

export interface Item {
  assignees: string[];
  author: Actor;
  body: string;
  claim?: Claim;
  /** @nullable */
  closed_at: string | null;
  comment_count: number;
  created_at: string;
  kind: string;
  labels: string[];
  /** The last message sent to the chat that works on it. */
  message?: Message;
  number: number;
  repo: string;
  start?: Start;
  state: string;
  title: string;
  updated_at: string;
}

export interface CreateIssueRequest {
  /** Logins, agents or machines; or @me, @owner or @machine. */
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
  claim?: Claim;
  /** @nullable */
  closed_at: string | null;
  comment_count: number;
  created_at: string;
  event_id?: number;
  kind: string;
  labels: string[];
  /** The last message sent to the chat that works on it. */
  message?: Message;
  number: number;
  repo: string;
  start?: Start;
  state: string;
  title: string;
  updated_at: string;
}

export interface ItemView {
  assignees: string[];
  author: Actor;
  body: string;
  claim?: Claim;
  /** @nullable */
  closed_at: string | null;
  comment_count: number;
  comments: Comment[];
  created_at: string;
  kind: string;
  labels: string[];
  /** The last message sent to the chat that works on it. */
  message?: Message;
  number: number;
  repo: string;
  start?: Start;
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
 * @nullable
 */
export type RenewClaimRequestState = typeof RenewClaimRequestState[keyof typeof RenewClaimRequestState] | null;


export const RenewClaimRequestState = {
  running: 'running',
  waiting: 'waiting',
} as const;

export interface RenewClaimRequest {
  /**
     * At most 1 KiB.
     * @nullable
     */
  note?: string | null;
  /** @nullable */
  state?: RenewClaimRequestState;
  /**
     * Seconds; defaults to the claim's.
     * @minimum 1
     * @maximum 86400
     */
  ttl?: number;
}

/**
 * Defaults to running.
 */
export type ClaimRequestState = typeof ClaimRequestState[keyof typeof ClaimRequestState];


export const ClaimRequestState = {
  running: 'running',
  waiting: 'waiting',
} as const;

export interface ClaimRequest {
  /** What it is doing or waiting for; at most 1 KiB. */
  note?: string;
  /**
     * The start request this claim answers, which it uses up.
     * @minimum 1
     */
  start?: number;
  /** Defaults to running. */
  state?: ClaimRequestState;
  /**
     * Seconds until it's stale; defaults to 900.
     * @minimum 1
     * @maximum 86400
     */
  ttl?: number;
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

/**
 * stop asks the chat to stop and releases its claim.
 */
export type MessageTermsKind = typeof MessageTermsKind[keyof typeof MessageTermsKind];


export const MessageTermsKind = {
  message: 'message',
  stop: 'stop',
} as const;

export interface MessageTerms {
  /**
     * What to tell the chat; empty with stop.
     * @maxLength 10000
     */
  body?: string;
  /** The chat that holds the issue's claim. */
  chat: string;
  /** stop asks the chat to stop and releases its claim. */
  kind: MessageTermsKind;
}

export interface StartTerms {
  /** An agent the machine offers; without it, the machine's default. */
  agent?: string;
  /** The text that was read. */
  body: string;
  /** One of the model's efforts; needs model. */
  effort?: string;
  /** The machine the issue is assigned to. */
  machine: string;
  /** One of the agent's models; without it, the agent's default. */
  model?: string;
  /** The title that was read. */
  title: string;
}

export interface Chat {
  id: string;
  machine: string;
  /** The last thing its agent said. */
  message: string;
  /** working, waiting, done, or gone when the machine no longer has it. */
  state: string;
  updated_at: string;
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
  claim?: Claim;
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
  /** The last message sent to the chat that works on it. */
  message?: Message;
  number: number;
  repo: string;
  start?: Start;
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
  /** The agents the machine in start_on offers. */
  agents: MachineAgent[];
  can_write: boolean;
  chat: Chat | null;
  checks: Checks | null;
  comments: RenderedComment[];
  /** Commits the pull request adds, up to 250. */
  commits: number;
  /** Files the pull request changes. */
  files: number;
  /** Whether the caller can sign a start request. */
  has_passkey: boolean;
  html: string;
  is_author: boolean;
  item: Item;
  merge: MergePlan | null;
  merge_error: string;
  pull: Pull | null;
  reviews: RenderedReview[];
  stack: StackPull[];
  /** The one machine an issue is assigned to. */
  start_on: string;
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
  claim?: Claim;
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
  /** The last message sent to the chat that works on it. */
  message?: Message;
  number: number;
  repo: string;
  start?: Start;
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
  claim?: Claim;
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
  /** The last message sent to the chat that works on it. */
  message?: Message;
  number: number;
  repo: string;
  reviews: Review[];
  /** Open pull requests stacked with this one, bottom first. */
  stack: StackPull[];
  start?: Start;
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

export interface ReviewTerms {
  /**
     * The review's text, as the chat gets it.
     * @minLength 1
     * @maxLength 10000
     */
  body: string;
  /**
     * The review it is about.
     * @minimum 1
     */
  review: number;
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
  concurrency_group?: string;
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

export interface RunArtifact {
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
  concurrency_group?: string;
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

export interface Upstream {
  created_at: string;
  /** GitHub's default branch at the last successful sync. */
  default_branch: string;
  repo: string;
  sync_error: string;
  /** Minutes between automatic syncs; 0 syncs only on request. */
  sync_interval: number;
  /** @nullable */
  synced_at: string | null;
  url: string;
  user: string;
}

export interface UpstreamWrite {
  created_at: string;
  /** GitHub's default branch at the last successful sync. */
  default_branch: string;
  event_id: number;
  repo: string;
  sync_error: string;
  /** Minutes between automatic syncs; 0 syncs only on request. */
  sync_interval: number;
  /** @nullable */
  synced_at: string | null;
  url: string;
  user: string;
}

export interface RefUpdate {
  new: string;
  old: string;
  ref: string;
}

export interface UpstreamSync {
  default_branch: string;
  event_id: number;
  /** The branch and tags the sync moved. */
  refs: RefUpdate[];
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

export interface BuildInfo {
  commit: string;
  date: string;
  go: string;
  version: string;
}

export type ListArtifactsParams = {
  /** Only this repository's artifacts, as owner/name. */
  repo?: string;
  /** Only this pull request's artifacts; needs repo. */
  pull?: number;
};

export type PublishArtifactParams = {
  /** Defaults to the name for a new artifact; empty keeps the current one. */
  title?: string;
  /** Empty keeps the current one. */
  description?: string;
  /** What changed in this version. */
  note?: string;
  /** Commit this version is for; defaults to the pull request's head. */
  commit?: string;
  /** Turns on the artifact's database; false keeps it as it is. */
  database?: boolean;
  /** owner/name; empty for an artifact outside any repository. */
  repo?: string;
  /**
   * Pull request number; needs repo and name.
   * @minimum 0
   */
  pull?: number;
  /** Publishing a name again on the same pull request adds a version. */
  name?: string;
};

export type ListArtifactDocumentsParams = {
  /** Only this collection's documents. */
  collection?: string;
};

export type DeleteArtifactDocumentParams = {
  /**
   * Refuse the deletion (409) unless the document has this revision.
   * @minimum 1
   */
  revision?: number;
};

export type AddArtifactVersionParams = {
  /** Defaults to the name for a new artifact; empty keeps the current one. */
  title?: string;
  /** Empty keeps the current one. */
  description?: string;
  /** What changed in this version. */
  note?: string;
  /** Commit this version is for; defaults to the pull request's head. */
  commit?: string;
  /** Turns on the artifact's database; false keeps it as it is. */
  database?: boolean;
};

export type ImportArtifactVersionParams = {
  title: string;
  description?: string;
  pinned?: boolean;
  created: string;
  updated: string;
  /** @pattern ^art[0-9a-z]{12}$ */
  version_id: string;
  version_created: string;
  note?: string;
};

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
  /** Items assigned to all of these names, @me, @owner or @machine. */
  assignee?: string[];
  /** none, running, waiting or stale; ignored for pull requests. */
  claim?: string;
  /** Defaults to 100. */
  limit?: number;
  /** Search the title or an exact issue/pull request number. */
  q?: string;
  /** Pull requests from this branch; ignored for issues. */
  head?: string;
  /** Pull requests into this branch; ignored for issues. */
  base?: string;
};

export type ReleaseClaimParams = {
  /** Release a claim another machine holds. */
  force?: boolean;
  /** Why the work couldn't start; at most 1 KiB. */
  reason?: string;
};

export type ListPullsParams = {
  /** open (default), closed or all; merged too for pull requests. */
  state?: string;
  /** Items carrying every one of these labels. */
  label?: string[];
  /** Items assigned to all of these names, @me, @owner or @machine. */
  assignee?: string[];
  /** none, running, waiting or stale; ignored for pull requests. */
  claim?: string;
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

