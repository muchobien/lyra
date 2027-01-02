package server

import (
	"encoding/json/jsontext"
	"net/http"
	"reflect"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/adapters/humachi"
	"github.com/go-chi/chi/v5"

	"github.com/muchobien/lyra/internal/store"
)

const apiDescription = `The JSON API behind the lyra CLI. Errors are {"error": "..."} with a 4xx or 5xx status.

Tokens have a scope (read < write < admin) and an optional list of repositories (owner/repo, or owner/*). Each
operation names the scope it needs; "unrestricted" means a token without a repository list. The tailnet identity
has full access.

Lyra-Agent, Lyra-Session, Lyra-Machine and Lyra-Chat headers are recorded with every write, and writes return the
event_id they recorded. While read-only mode is on, every write returns 503.`

func newAPI(router chi.Router) huma.API {
	huma.NewError = newAPIError
	huma.DefaultArrayNullable = false
	config := huma.DefaultConfig("Lyra API", "0")
	config.CreateHooks = nil
	config.DocsPath = ""
	config.SchemasPath = ""
	config.OpenAPIPath = "/api/openapi"
	config.Formats = map[string]huma.Format{
		"application/json":                  jsonFormat,
		"json":                              jsonFormat,
		"application/x-www-form-urlencoded": jsonFormat,
	}
	config.Info.Description = apiDescription
	config.Servers = []*huma.Server{{URL: "/"}}
	config.Components.SecuritySchemes = map[string]*huma.SecurityScheme{
		"token": {Type: "http", Scheme: "bearer", Description: "A Lyra token."},
		"basic": {
			Type:        "http",
			Scheme:      "basic",
			Description: "Any user name, with a Lyra token as the password. Meant for Git and registry clients.",
		},
		"tailnet": {
			Type:        "apiKey",
			In:          "header",
			Name:        "Tailscale-User-Login",
			Description: "Honoured only from a --trusted-proxy address, for logins in --allow-login.",
		},
	}
	config.Security = []map[string][]string{{"token": {}}, {"basic": {}}, {"tailnet": {}}}
	config.Components.Schemas.RegisterTypeAlias(reflect.TypeFor[jsontext.Value](), reflect.TypeFor[any]())
	return humachi.New(router.With(withRequest), config)
}

func OpenAPI() *huma.OpenAPI {
	api := newAPI(chi.NewRouter())
	(&Server{}).registerAPI(api)
	return api.OpenAPI()
}

func (s *Server) registerAPI(api huma.API) {
	s.registerAccount(api)
	s.registerPushDevices(api)
	s.registerPasskeys(api)
	s.registerOwners(api)
	s.registerRepos(api)
	s.registerEvents(api)
	s.registerIssues(api)
	s.registerMachines(api)
	s.registerPulls(api)
	s.registerReviews(api)
	s.registerReviewMessages(api)
	s.registerGitea(api)
	s.registerUpstreams(api)
	s.registerReleases(api)
	s.registerReleaseFiles(api)
	s.registerArtifacts(api)
	s.registerArtifactComments(api)
	s.registerArtifactMessages(api)
	s.registerArtifactDocuments(api)
	s.registerRuns(api)
	s.registerActionsSettings(api)
	s.registerRunners(api)
	s.registerAdmin(api)
	s.registerWorkspaces(api)
}

func text(contentType, description string) *huma.Response {
	return &huma.Response{
		Description: description,
		Content:     map[string]*huma.MediaType{contentType: {Schema: &huma.Schema{Type: "string"}}},
	}
}

func (s *Server) registerAccount(api huma.API) {
	tags := []string{"Account"}
	register(api, huma.Operation{
		OperationID: "getMe", Method: http.MethodGet, Path: "/api/me", Tags: tags,
		Summary: "The caller's identity", Description: "Scope: any.",
	}, s.handleMe)
	register(api, huma.Operation{
		OperationID: "getVersion", Method: http.MethodGet, Path: "/api/version", Tags: tags,
		Summary: "The server's version, commit and build date", Description: "Scope: any.",
	}, s.handleVersion)
	register(api, huma.Operation{
		OperationID: "listTokens", Method: http.MethodGet, Path: "/api/tokens", Tags: tags,
		Summary: "List the caller's tokens", Description: "Scope: admin, unrestricted.",
	}, s.handleListTokens)
	register(api, huma.Operation{
		OperationID: "createToken", Method: http.MethodPost, Path: "/api/tokens", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Create a token",
		Description: "Scope: admin, unrestricted. The secret is returned once; only its SHA-256 hash is stored.",
	}, s.handleCreateToken)
	register(api, huma.Operation{
		OperationID: "revokeToken", Method: http.MethodDelete, Path: "/api/tokens/{id}", Tags: tags,
		Summary: "Revoke a token", Description: "Scope: admin, unrestricted.",
	}, s.handleDeleteToken)
	register(api, huma.Operation{
		OperationID: "listKeys", Method: http.MethodGet, Path: "/api/keys", Tags: tags,
		Summary: "List the caller's SSH keys", Description: "Scope: read, unrestricted.",
	}, s.handleListKeys)
	register(api, huma.Operation{
		OperationID: "createKey", Method: http.MethodPost, Path: "/api/keys", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Register an SSH signing key",
		Description: "Scope: admin, unrestricted. Signing keys verify commit and tag signatures.",
	}, s.handleCreateKey)
	register(api, huma.Operation{
		OperationID: "deleteKey", Method: http.MethodDelete, Path: "/api/keys/{id}", Tags: tags,
		Summary: "Delete an SSH key", Description: "Scope: admin, unrestricted.",
	}, s.handleDeleteKey)
	register(api, huma.Operation{
		OperationID: "getSigningKey", Method: http.MethodGet, Path: "/api/signing-key", Tags: tags,
		Summary:     "Lyra's own commit signing key",
		Description: "Scope: any. Includes an allowed_signers line for git verify-commit.",
	}, s.handleSigningKey)
}

func (s *Server) registerPushDevices(api huma.API) {
	tags := []string{"Notifications"}
	devices := "/api/push/devices"
	register(api, huma.Operation{
		OperationID: "getPushKey", Method: http.MethodGet, Path: "/api/push/key", Tags: tags,
		Summary: "The key browsers subscribe to notifications with", Description: "Scope: admin, unrestricted.",
	}, s.handlePushKey)
	register(api, huma.Operation{
		OperationID: "listPushDevices", Method: http.MethodGet, Path: devices, Tags: tags,
		Summary: "List the devices the caller gets notifications on", Description: "Scope: admin, unrestricted.",
	}, s.handleListPushDevices)
	register(api, huma.Operation{
		OperationID: "savePushDevice", Method: http.MethodPut, Path: devices, Tags: tags,
		Summary:     "Add a device, or change the one with this endpoint",
		Description: "Scope: admin, unrestricted. The endpoint must be on a push service in --push-services.",
	}, s.handleSavePushDevice)
	register(api, huma.Operation{
		OperationID: "testPushDevice", Method: http.MethodPost, Path: devices + "/{id}/test", Tags: tags,
		Summary:     "Send a test notification to a device",
		Description: "Scope: admin, unrestricted. Returns 502 with the reason when the push service refuses it.",
	}, s.handleTestPushDevice)
	register(api, huma.Operation{
		OperationID: "deletePushDevice", Method: http.MethodDelete, Path: devices + "/{id}", Tags: tags,
		Summary: "Stop notifications on a device", Description: "Scope: admin, unrestricted.",
	}, s.handleDeletePushDevice)
}

func (s *Server) registerPasskeys(api huma.API) {
	tags := []string{"Passkeys"}
	passkeys := "/api/passkeys"
	register(api, huma.Operation{
		OperationID: "listPasskeys", Method: http.MethodGet, Path: passkeys, Tags: tags,
		Summary: "List the caller's passkeys", Description: "Scope: admin, unrestricted.",
	}, s.handleListPasskeys)
	register(api, huma.Operation{
		OperationID: "challengePasskey", Method: http.MethodPost, Path: passkeys + "/challenge", Tags: tags,
		Summary: "Ask for the signature that adding or removing a passkey needs",
		Description: "Scope: admin, unrestricted. Returns the options for navigator.credentials.get. The signature " +
			"is good once, within 5 minutes, for adding a passkey, or for removing the one in remove.",
	}, s.handleChallengePasskey)
	register(api, huma.Operation{
		OperationID: "beginPasskey", Method: http.MethodPost, Path: passkeys + "/options", Tags: tags,
		Summary: "Begin adding a passkey",
		Description: "Scope: admin, unrestricted. Returns the options for navigator.credentials.create. Needs the " +
			"signature of an existing passkey, except for the first one.",
	}, s.handleBeginPasskey)
	register(api, huma.Operation{
		OperationID: "addPasskey", Method: http.MethodPost, Path: passkeys, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Add the passkey the browser created",
		Description: "Scope: admin, unrestricted. Every device of the caller is notified.",
	}, s.handleAddPasskey)
	register(api, huma.Operation{
		OperationID: "removePasskey", Method: http.MethodPost, Path: passkeys + "/{id}/remove", Tags: tags,
		Summary: "Remove a passkey", Description: "Scope: admin, unrestricted. Needs a passkey's signature.",
	}, s.handleRemovePasskey)
}

func (s *Server) registerOwners(api huma.API) {
	tags := []string{"Owners"}
	register(api, huma.Operation{
		OperationID: "listOwners", Method: http.MethodGet, Path: "/api/owners", Tags: tags,
		Summary: "List owners with the repositories the caller can read", Description: "Scope: any.",
	}, s.handleListOwners)
	register(api, huma.Operation{
		OperationID: "createOwner", Method: http.MethodPost, Path: "/api/owners", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Create an owner", Description: "Scope: admin, unrestricted.",
	}, s.handleCreateOwner)
	register(api, huma.Operation{
		OperationID: "getOwner", Method: http.MethodGet, Path: "/api/owners/{owner}", Tags: tags,
		Summary: "Get an owner with its repositories", Description: "Scope: any.",
	}, s.handleGetOwner)
	register(api, huma.Operation{
		OperationID: "deleteOwner", Method: http.MethodDelete, Path: "/api/owners/{owner}", Tags: tags,
		Summary: "Delete an owner that has no repositories", Description: "Scope: admin, unrestricted.",
	}, s.handleDeleteOwner)
}

func (s *Server) registerRepos(api huma.API) {
	tags := []string{"Repositories"}
	register(api, huma.Operation{
		OperationID: "listRepos", Method: http.MethodGet, Path: "/api/repos", Tags: tags,
		Summary:     "List the repositories the caller can read",
		Description: "Scope: read. Branches are left out; get a repository to read them.",
	}, s.handleListRepos)
	register(api, huma.Operation{
		OperationID: "createRepo", Method: http.MethodPost, Path: "/api/repos", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Create a repository",
		Description: "Scope: admin. The owner must exist.",
	}, s.handleCreateRepo)
	register(api, huma.Operation{
		OperationID: "getRepo", Method: http.MethodGet, Path: "/api/repos/{owner}/{repo}", Tags: tags,
		Summary: "Get a repository", Description: "Scope: read.",
	}, s.handleGetRepo)
	register(api, huma.Operation{
		OperationID: "editRepo", Method: http.MethodPatch, Path: "/api/repos/{owner}/{repo}", Tags: tags,
		Summary: "Change a repository's settings", Description: "Scope: admin.",
	}, s.handleEditRepo)
	register(api, huma.Operation{
		OperationID: "deleteRepo", Method: http.MethodDelete, Path: "/api/repos/{owner}/{repo}", Tags: tags,
		Summary: "Delete a repository with its releases and images", Description: "Scope: admin.",
	}, s.handleDeleteRepo)
	register(api, huma.Operation{
		OperationID: "listCommits", Method: http.MethodGet, Path: "/api/repos/{owner}/{repo}/commits", Tags: tags,
		Summary: "List commits", Description: "Scope: read.",
	}, s.handleListCommits)
	register(api, huma.Operation{
		OperationID: "getCommit", Method: http.MethodGet, Path: "/api/repos/{owner}/{repo}/commits/{rev}",
		Tags: tags, Summary: "Get a commit", Description: "Scope: read.",
	}, s.handleGetCommit)
	register(api, huma.Operation{
		OperationID: "listBranches", Method: http.MethodGet, Path: "/api/repos/{owner}/{repo}/branches",
		Tags: tags, Summary: "List branches with their last commit and distance from the default branch",
		Description: "Scope: read. The default branch comes first, then the most recently updated.",
	}, s.handleListBranches)
	register(api, huma.Operation{
		OperationID: "deleteBranch", Method: http.MethodDelete, Path: "/api/repos/{owner}/{repo}/branches",
		Tags: tags, Summary: "Delete a branch",
		Description: "Scope: write. Refuses the default branch and branches a rule protects from deletion. " +
			"Records a push event, so pull requests and workflows see the deletion as they would a git push.",
	}, s.handleDeleteBranch)
	register(api, huma.Operation{
		OperationID: "compareRefs", Method: http.MethodGet, Path: "/api/repos/{owner}/{repo}/compare", Tags: tags,
		Summary: "Compare two refs: the commits head adds and the files it changes", Description: "Scope: read.",
	}, s.handleCompare)
	register(api, huma.Operation{
		OperationID: "getCompareDiff", Method: http.MethodGet, Path: "/api/repos/{owner}/{repo}/compare/diff",
		Tags: tags, Summary: "The unified diff of head since its merge base with base", Description: "Scope: read.",
		Responses: map[string]*huma.Response{"200": text("text/x-diff", "The diff")},
	}, s.handleCompareDiff)
	register(api, huma.Operation{
		OperationID: "listTags", Method: http.MethodGet, Path: "/api/repos/{owner}/{repo}/tags", Tags: tags,
		Summary: "List tags", Description: "Scope: read.",
	}, s.handleListTags)
}

func (s *Server) registerEvents(api huma.API) {
	tags := []string{"Events"}
	register(api, huma.Operation{
		OperationID: "listEvents", Method: http.MethodGet, Path: "/api/events", Tags: tags,
		Summary:     "List recent events",
		Description: "Scope: read. Account events (tokens, keys) need an unrestricted token.",
	}, s.handleListEvents)
	register(api, huma.Operation{
		OperationID: "streamEvents", Method: http.MethodGet, Path: "/api/events/stream", Tags: tags,
		Summary: "Stream events as server-sent events",
		Description: "Scope: read. Each message's id is the event id, its event the action, and its data an Event. " +
			"The stream starts with an id line holding the current position and sends a keepalive every 25 " +
			"seconds. Tokens see only events for repositories they can read. Every event delivered on an item " +
			"stream moves the position since=mine starts from.",
		Responses: map[string]*huma.Response{"200": text("text/event-stream", "Server-sent events")},
	}, stream[eventStreamInput](s.handleEventStream))
}

func (s *Server) registerIssues(api huma.API) {
	tags := []string{"Issues"}
	issues := "/api/repos/{owner}/{repo}/issues"
	labels := "/api/repos/{owner}/{repo}/labels"
	register(api, huma.Operation{
		OperationID: "listIssues", Method: http.MethodGet, Path: issues, Tags: tags,
		Summary: "List issues", Description: "Scope: read.",
	}, s.handleListIssues)
	register(api, huma.Operation{
		OperationID: "createIssue", Method: http.MethodPost, Path: issues, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Open an issue", Description: "Scope: write.",
	}, s.handleCreateIssue)
	register(api, huma.Operation{
		OperationID: "getIssue", Method: http.MethodGet, Path: issues + "/{number}", Tags: tags,
		Summary: "Get an issue with its comments", Description: "Scope: read.",
	}, s.handleGetIssue)
	register(api, huma.Operation{
		OperationID: "editIssue", Method: http.MethodPatch, Path: issues + "/{number}", Tags: tags,
		Summary:     "Edit an issue",
		Description: "Scope: write. Each change is recorded as its own event; event_id is the last one.",
	}, s.handleEditIssue)
	register(api, huma.Operation{
		OperationID: "commentIssue", Method: http.MethodPost, Path: issues + "/{number}/comments", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Comment on an issue", Description: "Scope: write.",
	}, s.handleCommentItem(kindIssue))
	s.registerClaims(api)
	register(api, huma.Operation{
		OperationID: "listLabels", Method: http.MethodGet, Path: labels, Tags: tags,
		Summary: "List labels", Description: "Scope: read.",
	}, s.handleListLabels)
	register(api, huma.Operation{
		OperationID: "createLabel", Method: http.MethodPost, Path: labels, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Create a label", Description: "Scope: write.",
	}, s.handleCreateLabel)
	register(api, huma.Operation{
		OperationID: "deleteLabel", Method: http.MethodDelete, Path: labels + "/{label}", Tags: tags,
		Summary: "Delete a label", Description: "Scope: write.",
	}, s.handleDeleteLabel)
}

func (s *Server) registerClaims(api huma.API) {
	claim := "/api/repos/{owner}/{repo}/issues/{number}/claim"
	tags := []string{"Issues"}
	register(api, huma.Operation{
		OperationID: "claimIssue", Method: http.MethodPost, Path: claim, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Claim an open issue to work on it",
		Description: "Scope: write. Returns 409 while anyone holds a claim that isn't stale, the caller included. " +
			"A claim that isn't renewed within its ttl becomes stale. Closing the issue releases it. With start, " +
			"also returns 409 unless that start request is waiting and is for the caller's machine.",
	}, s.handleClaimIssue)
	register(api, huma.Operation{
		OperationID: "renewClaim", Method: http.MethodPatch, Path: claim, Tags: tags,
		Summary: "Renew a claim, or change its state or note",
		Description: "Scope: write. Only for the login and machine that hold it, also once it's stale. " +
			"Records an event only when the state or note changes.",
	}, s.handleRenewClaim)
	register(api, huma.Operation{
		OperationID: "releaseClaim", Method: http.MethodDelete, Path: claim, Tags: tags,
		Summary: "Release a claim",
		Description: "Scope: write. Another machine's claim needs force. With a reason, the issue shows that the " +
			"work couldn't start, and issue.start_failed is recorded instead of issue.released.",
	}, s.handleReleaseClaim)
	start := "/api/repos/{owner}/{repo}/issues/{number}/start"
	register(api, huma.Operation{
		OperationID: "challengeStart", Method: http.MethodPost, Path: start + "/challenge", Tags: tags,
		Summary: "Ask for the signature that starting an issue needs",
		Description: "Scope: write. Returns the options for navigator.credentials.get. The signature is good once, " +
			"within 5 minutes, for this issue, machine, title and text. Returns 409 when the issue is closed, " +
			"has a claim that isn't stale, isn't assigned to exactly one machine or changed after it was read.",
	}, s.handleChallengeStart)
	register(api, huma.Operation{
		OperationID: "startIssue", Method: http.MethodPost, Path: start, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Ask the assigned machine to start an issue",
		Description: "Scope: write, with the signature of one of the caller's passkeys. The request expires after 10 " +
			"minutes, and is cancelled when the issue is closed or its title, text or assignees change.",
	}, s.handleStartIssue)
	message := "/api/repos/{owner}/{repo}/issues/{number}/message"
	register(api, huma.Operation{
		OperationID: "challengeMessage", Method: http.MethodPost, Path: message + "/challenge", Tags: tags,
		Summary: "Ask for the signature that a message to an issue's chat needs",
		Description: "Scope: write. Returns the options for navigator.credentials.get. The signature is good once, " +
			"within 5 minutes, for this message. Returns 409 when that chat doesn't hold the issue's claim, or " +
			"another message is waiting, which stop replaces.",
	}, s.handleChallengeMessage)
	register(api, huma.Operation{
		OperationID: "sendMessage", Method: http.MethodPost, Path: message, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Send a message to the chat that works on an issue, or stop it",
		Description: "Scope: write, with the signature of one of the caller's passkeys. The chat's machine delivers " +
			"it; after 10 minutes it expires.",
	}, s.handleSendMessage)
	register(api, huma.Operation{
		OperationID: "answerMessage", Method: http.MethodPut, Path: message, Tags: tags,
		Summary: "Take a waiting message to deliver it, or say why it failed",
		Description: "Scope: write, from the chat's machine. A message can be taken once, and is sent from then on. " +
			"With reason, a taken message is marked as failed.",
	}, s.handleAnswerMessage(kindIssue))
	tasks := "/api/repos/{owner}/{repo}/tasks"
	register(api, huma.Operation{
		OperationID: "challengeTask", Method: http.MethodPost, Path: tasks + "/challenge", Tags: tags,
		Summary: "Ask for the signature that opening and starting an issue at once needs",
		Description: "Scope: write. Returns the options for navigator.credentials.get. The signature is good once, " +
			"within 5 minutes, for this machine, title, text and agent. Returns 409 when the machine doesn't start " +
			"this repository's issues.",
	}, s.handleChallengeTask)
	register(api, huma.Operation{
		OperationID: "createTask", Method: http.MethodPost, Path: tasks, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Open an issue for a machine and ask it to start",
		Description: "Scope: write, with the signature of one of the caller's passkeys. The issue is assigned to the " +
			"machine, and its start request expires after 10 minutes.",
	}, s.handleCreateTask)
}

func (s *Server) registerMachines(api huma.API) {
	tags := []string{"Machines"}
	machine := "/api/machines/{machine}"
	register(api, huma.Operation{
		OperationID: "listMachines", Method: http.MethodGet, Path: "/api/machines", Tags: tags,
		Summary: "List the machines that start issues", Description: "Scope: read, unrestricted.",
	}, s.handleListMachines)
	register(api, huma.Operation{
		OperationID: "reportMachine", Method: http.MethodPut, Path: machine, Tags: tags,
		Summary: "Say which agents a machine can start, and for which repositories",
		Description: "Scope: write, unrestricted, from that machine: its name in Lyra-Machine. Starting an issue " +
			"there can then choose one of the agents and models, and the pages of those repositories offer to ask " +
			"an agent there.",
	}, s.handleReportMachine)
	register(api, huma.Operation{
		OperationID: "listWantedChats", Method: http.MethodGet, Path: machine + "/chats", Tags: tags,
		Summary: "List the machine's chats that Lyra shows",
		Description: "Scope: write, unrestricted, from that machine. They hold the claims of open issues or opened " +
			"pull requests that are still open.",
	}, s.handleWantedChats)
	register(api, huma.Operation{
		OperationID: "reportChats", Method: http.MethodPut, Path: machine + "/chats", Tags: tags,
		Summary: "Say what the machine's chats are doing",
		Description: "Scope: write, unrestricted, from that machine. Replaces its last report. Chats that Lyra " +
			"doesn't show are dropped.",
	}, s.handleReportChats)
}

func (s *Server) registerPulls(api huma.API) {
	tags := []string{"Pull requests"}
	pulls := "/api/repos/{owner}/{repo}/pulls"
	register(api, huma.Operation{
		OperationID: "listPulls", Method: http.MethodGet, Path: pulls, Tags: tags,
		Summary: "List pull requests", Description: "Scope: read.",
	}, s.handleListPulls)
	register(api, huma.Operation{
		OperationID: "createPull", Method: http.MethodPost, Path: pulls, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Open a pull request",
		Description: "Scope: write. actions lists the Actions runs it queued.",
	}, s.handleCreatePull)
	register(api, huma.Operation{
		OperationID: "getPull", Method: http.MethodGet, Path: pulls + "/{number}", Tags: tags,
		Summary:     "Get a pull request with its merge status, reviews, comments and checks",
		Description: "Scope: read.",
	}, s.handleGetPull)
	register(api, huma.Operation{
		OperationID: "editPull", Method: http.MethodPatch, Path: pulls + "/{number}", Tags: tags,
		Summary: "Edit a pull request",
		Description: "Scope: write. Each change is recorded as its own event; event_id is the last one. " +
			"Reopening syncs the pull request with its head branch, and is refused if that branch was deleted.",
	}, s.handleEditPull)
	register(api, huma.Operation{
		OperationID: "commentPull", Method: http.MethodPost, Path: pulls + "/{number}/comments", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Comment on a pull request, optionally on a line of its diff",
		Description: "Scope: write.",
	}, s.handleCommentItem(kindPull))
	register(api, huma.Operation{
		OperationID: "listPullCommits", Method: http.MethodGet, Path: pulls + "/{number}/commits", Tags: tags,
		Summary: "List a pull request's commits", Description: "Scope: read.",
	}, s.handlePullCommits)
	register(api, huma.Operation{
		OperationID: "getPullDiff", Method: http.MethodGet, Path: pulls + "/{number}/diff", Tags: tags,
		Summary: "The unified diff against the merge base", Description: "Scope: read.",
		Responses: map[string]*huma.Response{"200": text("text/x-diff", "The diff")},
	}, s.handlePullDiff)
	register(api, huma.Operation{
		OperationID: "listPullFiles", Method: http.MethodGet, Path: pulls + "/{number}/files", Tags: tags,
		Summary: "List changed files", Description: "Scope: read.",
	}, s.handlePullFiles)
	register(api, huma.Operation{
		OperationID: "getPullStack", Method: http.MethodGet, Path: pulls + "/{number}/stack", Tags: tags,
		Summary: "List the open pull requests stacked with a pull request",
		Description: "Scope: read. A stack is the open pull requests linked by basing one on another's head " +
			"branch, bottom first, each after the one it's based on. Empty when the pull request isn't stacked.",
	}, s.handleGetPullStack)
}

func (s *Server) registerGitea(api huma.API) {
	repository := "/api/v1/repos/{owner}/{repo}"
	register(api, huma.Operation{
		OperationID: "listGiteaPulls", Method: http.MethodGet, Path: repository + "/pulls", Hidden: true,
		Summary: "List pull requests in Gitea's format, last updated first", Description: "Scope: read.",
	}, s.handleGiteaPulls)
	register(api, huma.Operation{
		OperationID: "getGiteaPull", Method: http.MethodGet, Path: repository + "/pulls/{number}", Hidden: true,
		Summary: "Get a pull request in Gitea's format", Description: "Scope: read.",
	}, s.handleGiteaPull)
	register(api, huma.Operation{
		OperationID: "getGiteaStatus", Method: http.MethodGet, Path: repository + "/commits/{sha}/status", Hidden: true,
		Summary: "Get the checks of a commit in Gitea's format", Description: "Scope: read.",
	}, s.handleGiteaStatus)
}

func (s *Server) registerReviews(api huma.API) {
	pulls := "/api/repos/{owner}/{repo}/pulls"
	register(api, huma.Operation{
		OperationID: "mergePull", Method: http.MethodPost, Path: pulls + "/{number}/merge",
		Tags: []string{"Pull requests"}, Summary: "Merge a pull request",
		Description: "Scope: write. Returns 409 on conflicts, when a branch moved, or when head_sha doesn't " +
			"match the head branch.",
	}, s.handleMergePull)
	register(api, huma.Operation{
		OperationID: "mergePullStack", Method: http.MethodPost, Path: pulls + "/{number}/stack/merge",
		Tags: []string{"Pull requests"}, Summary: "Merge a pull request and the ones it is stacked on",
		Description: "Scope: write. Squashes each pull request from the bottom of the stack up to this one " +
			"into the bottom one's base, in order, and moves that branch once. Every pull request must " +
			"pass the base's branch rules; any conflict or block merges none and returns 409.",
	}, s.handleMergePullStack)
	register(api, huma.Operation{
		OperationID: "reviewPull", Method: http.MethodPost, Path: pulls + "/{number}/reviews",
		Tags: []string{"Pull requests"}, DefaultStatus: http.StatusCreated,
		Summary:     "Review a pull request's current head commit",
		Description: "Scope: write. Authors can't approve or request changes on their own pull requests.",
	}, s.handleReviewPull)
	rules := "/api/repos/{owner}/{repo}/rules"
	tags := []string{"Rules"}
	register(api, huma.Operation{
		OperationID: "listRules", Method: http.MethodGet, Path: rules, Tags: tags,
		Summary: "List branch rules", Description: "Scope: read.",
	}, s.handleListRules)
	register(api, huma.Operation{
		OperationID: "setRule", Method: http.MethodPost, Path: rules, Tags: tags,
		Summary: "Create or replace the rule for a branch pattern", Description: "Scope: admin.",
	}, s.handleSetRule)
	register(api, huma.Operation{
		OperationID: "deleteRule", Method: http.MethodDelete, Path: rules, Tags: tags,
		Summary: "Delete a branch rule", Description: "Scope: admin.",
	}, s.handleDeleteRule)
}

func (s *Server) registerReviewMessages(api huma.API) {
	tags := []string{"Pull requests"}
	message := "/api/repos/{owner}/{repo}/pulls/{number}/message"
	register(api, huma.Operation{
		OperationID: "challengeReviewMessage", Method: http.MethodPost, Path: message + "/challenge", Tags: tags,
		Summary: "Ask for the signature that sending a review to an agent needs",
		Description: "Scope: write. Returns the options for navigator.credentials.get. The signature is good once, " +
			"within 5 minutes, for this review and text. Returns 409 when the pull request isn't open or wasn't " +
			"opened from a machine, the review has no text, or another one is waiting.",
	}, s.handleChallengeReview)
	register(api, huma.Operation{
		OperationID: "sendReviewMessage", Method: http.MethodPost, Path: message, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Send a review to the chat that opened a pull request",
		Description: "Scope: write, with the signature of one of the caller's passkeys. The machine that opened the " +
			"pull request delivers it, to a new chat when that one can't continue; after 10 minutes it expires. " +
			"Closing or merging the pull request cancels it.",
	}, s.handleSendReview)
	register(api, huma.Operation{
		OperationID: "answerReviewMessage", Method: http.MethodPut, Path: message, Tags: tags,
		Summary: "Take a waiting review to deliver it, or say why it failed",
		Description: "Scope: write, from the pull request's machine. A review can be taken once, and is sent from " +
			"then on. With reason, a taken one is marked as failed, which notifies the login's devices.",
	}, s.handleAnswerMessage(kindPull))
}

func (s *Server) registerUpstreams(api huma.API) {
	upstream := "/api/repos/{owner}/{repo}/upstream"
	tags := []string{"Upstream"}
	register(api, huma.Operation{
		OperationID: "getUpstream", Method: http.MethodGet, Path: upstream, Tags: tags,
		Summary: "The GitHub repository this one mirrors, with its last sync", Description: "Scope: read.",
	}, s.handleGetUpstream)
	register(api, huma.Operation{
		OperationID: "setUpstream", Method: http.MethodPut, Path: upstream, Tags: tags,
		Summary: "Set the public GitHub repository this one mirrors",
		Description: "Scope: admin. The repository then refuses pushes and merges. " +
			"Doesn't sync; call syncUpstream for that.",
	}, s.handleSetUpstream)
	register(api, huma.Operation{
		OperationID: "deleteUpstream", Method: http.MethodDelete, Path: upstream, Tags: tags,
		Summary: "Stop mirroring", Description: "Scope: admin. Branches and tags stay.",
	}, s.handleDeleteUpstream)
	register(api, huma.Operation{
		OperationID: "syncUpstream", Method: http.MethodPost, Path: upstream + "/sync", Tags: tags,
		Summary: "Copy GitHub's default branch and tags",
		Description: "Scope: write. Moves the refs that changed on GitHub. Other branches, and tags GitHub " +
			"doesn't have, stay. The first sync is refused when the branch has commits GitHub doesn't.",
	}, s.handleSyncUpstream)
}

func pathParams(names ...string) []*huma.Param {
	params := []*huma.Param{}
	for _, name := range names {
		schema := &huma.Schema{Type: "string"}
		params = append(params, &huma.Param{Name: name, In: "path", Required: true, Schema: schema})
	}
	return params
}

func (s *Server) registerReleases(api huma.API) {
	tags := []string{"Releases"}
	releases := "/api/repos/{owner}/{repo}/releases"
	register(api, huma.Operation{
		OperationID: "listReleases", Method: http.MethodGet, Path: releases, Tags: tags,
		Summary: "List releases", Description: "Scope: read. Drafts are listed only with write access.",
	}, s.handleListReleases)
	register(api, huma.Operation{
		OperationID: "createRelease", Method: http.MethodPost, Path: releases, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Create a release",
		Description: "Scope: write. Publishing creates the tag at target if it doesn't exist; an existing tag is " +
			"never moved, so target must match it. actions lists the Actions runs it queued.",
	}, s.handleCreateRelease)
	register(api, huma.Operation{
		OperationID: "getLatestRelease", Method: http.MethodGet, Path: releases + "/latest", Tags: tags,
		Summary: "The most recently published release that isn't a prerelease", Description: "Scope: read.",
	}, s.handleLatestRelease)
	register(api, huma.Operation{
		OperationID: "previewReleaseNotes", Method: http.MethodGet, Path: releases + "/notes", Tags: tags,
		Summary: "Preview generated release notes", Description: "Scope: read.",
	}, s.handleReleaseNotes)
	api.OpenAPI().AddOperation(&huma.Operation{
		OperationID: "getReleaseByTag", Method: http.MethodGet, Path: releases + "/tags/{tag}", Tags: tags,
		Summary: "Get a release by tag", Description: "Scope: read. The tag may contain slashes.",
		Parameters: pathParams("owner", "repo", "tag"),
		Responses: map[string]*huma.Response{"200": {
			Description: "OK",
			Content: map[string]*huma.MediaType{"application/json": {
				Schema: api.OpenAPI().Components.Schemas.Schema(reflect.TypeFor[store.Release](), true, ""),
			}},
		}},
	})
	register(api, huma.Operation{
		OperationID: "getRelease", Method: http.MethodGet, Path: releases + "/{id}", Tags: tags,
		Summary: "Get a release", Description: "Scope: read.",
	}, s.handleGetRelease)
	register(api, huma.Operation{
		OperationID: "editRelease", Method: http.MethodPatch, Path: releases + "/{id}", Tags: tags,
		Summary: "Edit or publish a release", Description: "Scope: write. draft: false publishes it.",
	}, s.handleEditRelease)
	register(api, huma.Operation{
		OperationID: "deleteRelease", Method: http.MethodDelete, Path: releases + "/{id}", Tags: tags,
		Summary: "Delete a release and its assets", Description: "Scope: write.",
	}, s.handleDeleteRelease)
}

func (s *Server) registerReleaseFiles(api huma.API) {
	tags := []string{"Releases"}
	assets := "/api/repos/{owner}/{repo}/releases/{id}/assets"
	file := map[string]*huma.Response{"200": text("application/octet-stream", "The file; its ETag is its sha256")}
	register(api, huma.Operation{
		OperationID: "uploadAsset", Method: http.MethodPost, Path: assets, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Upload an asset",
		Description: "Scope: write. The request body is the file; its Content-Type is stored with it.",
		RequestBody: &huma.RequestBody{Required: true, Content: map[string]*huma.MediaType{
			"application/octet-stream": {Schema: &huma.Schema{Type: "string", Format: "binary"}},
		}},
		Responses: map[string]*huma.Response{"201": {
			Description: "Created",
			Content: map[string]*huma.MediaType{"application/json": {
				Schema: api.OpenAPI().Components.Schemas.Schema(reflect.TypeFor[assetWrite](), true, ""),
			}},
		}},
	}, stream[uploadAssetInput](s.handleUploadAsset))
	register(api, huma.Operation{
		OperationID: "downloadAsset", Method: http.MethodGet, Path: assets + "/{name}", Tags: tags,
		Summary: "Download an asset", Description: "Scope: read. Supports range requests.", Responses: file,
	}, stream[assetInput](s.handleDownloadAsset))
	register(api, huma.Operation{
		OperationID: "deleteAsset", Method: http.MethodDelete, Path: assets + "/{name}", Tags: tags,
		Summary: "Delete an asset", Description: "Scope: write.",
	}, s.handleDeleteAsset)
	api.OpenAPI().AddOperation(&huma.Operation{
		OperationID: "downloadAssetByTag", Method: http.MethodGet,
		Path: "/{owner}/{repo}/releases/download/{tag}/{name}", Tags: tags, Summary: "Download an asset by tag",
		Description: "Scope: read. A stable URL with range support; the tag may contain slashes.",
		Parameters:  pathParams("owner", "repo", "tag", "name"), Responses: file,
	})
	api.OpenAPI().AddOperation(&huma.Operation{
		OperationID: "downloadLatestAsset", Method: http.MethodGet,
		Path: "/{owner}/{repo}/releases/latest/download/{name}", Tags: tags,
		Summary: "Download an asset of the latest release", Description: "Scope: read.",
		Parameters: pathParams("owner", "repo", "name"), Responses: file,
	})
	register(api, huma.Operation{
		OperationID: "uploadAttachment", Method: http.MethodPost, Path: "/api/repos/{owner}/{repo}/attachments",
		Tags: []string{"Attachments"}, DefaultStatus: http.StatusCreated, Summary: "Upload an image or video",
		Description: "Scope: write. The request body is the file: a PNG, JPEG, GIF, WebP or AVIF image, " +
			"or an MP4, WebM or QuickTime video, with that Content-Type. Link the returned url from Markdown " +
			"as ![alt](url); a video renders as a player.",
		RequestBody: &huma.RequestBody{Required: true, Content: map[string]*huma.MediaType{
			"application/octet-stream": {Schema: &huma.Schema{Type: "string", Format: "binary"}},
		}},
		Responses: map[string]*huma.Response{"201": {
			Description: "Created",
			Content: map[string]*huma.MediaType{"application/json": {
				Schema: api.OpenAPI().Components.Schemas.Schema(reflect.TypeFor[store.Attachment](), true, ""),
			}},
		}},
	}, stream[uploadAttachmentInput](s.handleUploadAttachment))
	api.OpenAPI().AddOperation(&huma.Operation{
		OperationID: "downloadAttachment", Method: http.MethodGet,
		Path: "/{owner}/{repo}/attachments/{id}/{name}", Tags: []string{"Attachments"},
		Summary: "Download an attachment", Description: "Scope: read. Supports range requests.",
		Parameters: pathParams("owner", "repo", "id", "name"), Responses: file,
	})
	register(api, huma.Operation{
		OperationID: "listImages", Method: http.MethodGet, Path: "/api/repos/{owner}/{repo}/images",
		Tags: []string{"Images"}, Summary: "List container image tags",
		Description: "Scope: read. Images are pushed and pulled through the OCI distribution API at /v2/.",
	}, s.handleListImages)
}

func (s *Server) registerArtifacts(api huma.API) {
	tags := []string{"Artifacts"}
	artifact := "/api/artifacts/{id}"
	content := &huma.RequestBody{Required: true, Content: map[string]*huma.MediaType{
		"application/gzip": {Schema: &huma.Schema{Type: "string", Format: "binary"}},
		"text/html":        {Schema: &huma.Schema{Type: "string"}},
	}}
	published := map[string]*huma.Response{"201": {
		Description: "Created",
		Content: map[string]*huma.MediaType{"application/json": {
			Schema: api.OpenAPI().Components.Schemas.Schema(reflect.TypeFor[artifactWrite](), true, ""),
		}},
	}}
	register(api, huma.Operation{
		OperationID: "listArtifacts", Method: http.MethodGet, Path: "/api/artifacts", Tags: tags,
		Summary:     "List artifacts, pinned ones first, then the most recently updated",
		Description: "Scope: read. Artifacts outside a repository are listed only for unrestricted tokens.",
	}, s.handleListArtifacts)
	register(api, huma.Operation{
		OperationID: "publishArtifact", Method: http.MethodPost, Path: "/api/artifacts", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Publish an artifact",
		Description: "Scope: write; unrestricted without a repository. The request body is an HTML page, or a " +
			"gzipped tar with index.html at its root, of at most 100 MiB unpacked.",
		RequestBody: content, Responses: published,
	}, stream[publishArtifactInput](s.handlePublishArtifact))
	register(api, huma.Operation{
		OperationID: "getArtifact", Method: http.MethodGet, Path: artifact, Tags: tags,
		Summary: "Get an artifact with its versions", Description: "Scope: read.",
	}, s.handleGetArtifact)
	register(api, huma.Operation{
		OperationID: "editArtifact", Method: http.MethodPatch, Path: artifact, Tags: tags,
		Summary: "Change an artifact's title or description, or pin it", Description: "Scope: write.",
	}, s.handleEditArtifact)
	register(api, huma.Operation{
		OperationID: "deleteArtifact", Method: http.MethodDelete, Path: artifact, Tags: tags,
		Summary: "Delete an artifact and its versions", Description: "Scope: write.",
	}, s.handleDeleteArtifact)
	register(api, huma.Operation{
		OperationID: "addArtifactVersion", Method: http.MethodPost, Path: artifact + "/versions", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Publish a new version of an artifact",
		Description: "Scope: write. Takes the same request body as publishing an artifact.",
		RequestBody: content, Responses: published,
	}, stream[addArtifactVersionInput](s.handleAddArtifactVersion))
	register(api, huma.Operation{
		OperationID: "importArtifactVersion", Method: http.MethodPut, Path: artifact + "/versions/{number}", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Import a version of an artifact with its IDs and dates",
		Description: "Scope: admin, unrestricted. Creates the artifact, outside any repository, when it doesn't " +
			"exist. Records no event. Takes the same request body as publishing an artifact.",
		RequestBody: content, Responses: map[string]*huma.Response{"201": {
			Description: "Created",
			Content: map[string]*huma.MediaType{"application/json": {
				Schema: api.OpenAPI().Components.Schemas.Schema(reflect.TypeFor[store.Artifact](), true, ""),
			}},
		}},
	}, stream[importArtifactVersionInput](s.handleImportArtifactVersion))
	register(api, huma.Operation{
		OperationID: "deleteArtifactVersion", Method: http.MethodDelete, Path: artifact + "/versions/{number}",
		Tags: tags, Summary: "Delete a version of an artifact",
		Description: "Scope: write. The only version left can't be deleted.",
	}, s.handleDeleteArtifactVersion)
}

func (s *Server) registerArtifactComments(api huma.API) {
	tags := []string{"Artifacts"}
	comments := "/api/artifacts/{id}/comments"
	register(api, huma.Operation{
		OperationID: "listArtifactComments", Method: http.MethodGet, Path: comments, Tags: tags,
		Summary: "List an artifact's comments, oldest first", Description: "Scope: read.",
	}, s.handleListArtifactComments)
	register(api, huma.Operation{
		OperationID: "commentArtifact", Method: http.MethodPost, Path: comments, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Comment on a version of an artifact", Description: "Scope: write.",
	}, s.handleCommentArtifact)
}

func (s *Server) registerArtifactMessages(api huma.API) {
	tags := []string{"Artifacts"}
	message := "/api/artifacts/{id}/message"
	register(api, huma.Operation{
		OperationID: "challengeArtifactMessage", Method: http.MethodPost, Path: message + "/challenge", Tags: tags,
		Summary: "Ask for the signature that sending a comment to an artifact's chat needs",
		Description: "Scope: write. Returns the options for navigator.credentials.get. The signature is good once, " +
			"within 5 minutes, for this artifact, chat and comment. Returns 409 when the latest version was " +
			"published by no chat or by another one, the comment isn't the caller's, or another one is waiting.",
	}, s.handleChallengeArtifactMessage)
	register(api, huma.Operation{
		OperationID: "sendArtifactMessage", Method: http.MethodPost, Path: message, Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Send a comment to the chat that published an artifact",
		Description: "Scope: write, with the signature of one of the caller's passkeys. Saves a new comment and " +
			"sends it, or sends an earlier one again. The chat's machine delivers it; after 10 minutes it expires.",
	}, s.handleSendArtifactMessage)
	register(api, huma.Operation{
		OperationID: "answerArtifactMessage", Method: http.MethodPut, Path: message, Tags: tags,
		Summary: "Take a waiting comment to deliver it, or say why it failed",
		Description: "Scope: write, from the chat's machine. A comment can be taken once, and is sent from then on. " +
			"With reason, a taken one is marked as failed.",
	}, s.handleAnswerArtifactMessage)
}

func (s *Server) registerArtifactDocuments(api huma.API) {
	tags := []string{"Artifacts"}
	documents := "/api/artifacts/{id}/documents"
	document := documents + "/{collection}/{document}"
	register(api, huma.Operation{
		OperationID: "listArtifactDocuments", Method: http.MethodGet, Path: documents, Tags: tags,
		Summary:     "List the documents in an artifact's database, by collection and id",
		Description: "Scope: read. Refused (409) when the artifact has no database, as are the other calls.",
	}, s.handleListDocuments)
	register(api, huma.Operation{
		OperationID: "getArtifactDocument", Method: http.MethodGet, Path: document, Tags: tags,
		Summary: "Get a document", Description: "Scope: read.",
	}, s.handleGetDocument)
	register(api, huma.Operation{
		OperationID: "setArtifactDocument", Method: http.MethodPut, Path: document, Tags: tags,
		Summary: "Create or replace a document",
		Description: "Scope: write. A document holds at most 256 KiB of JSON, and a database 5,000 documents " +
			"and 20 MiB.",
	}, s.handleSetDocument)
	register(api, huma.Operation{
		OperationID: "updateArtifactDocument", Method: http.MethodPatch, Path: document, Tags: tags,
		Summary:     "Replace some top-level fields of a document",
		Description: "Scope: write. Fields that data doesn't name stay as they are.",
	}, s.handleUpdateDocument)
	register(api, huma.Operation{
		OperationID: "deleteArtifactDocument", Method: http.MethodDelete, Path: document, Tags: tags,
		Summary: "Delete a document", Description: "Scope: write.",
	}, s.handleDeleteDocument)
}

func (s *Server) registerRuns(api huma.API) {
	tags := []string{"Actions"}
	runs := "/api/repos/{owner}/{repo}/runs"
	register(api, huma.Operation{
		OperationID: "listRuns", Method: http.MethodGet, Path: runs, Tags: tags,
		Summary: "List Actions runs", Description: "Scope: read.",
	}, s.handleListRuns)
	register(api, huma.Operation{
		OperationID: "getRun", Method: http.MethodGet, Path: runs + "/{number}", Tags: tags,
		Summary: "Get a run with its jobs and steps", Description: "Scope: read.",
	}, s.handleGetRun)
	register(api, huma.Operation{
		OperationID: "getJobLogs", Method: http.MethodGet, Path: runs + "/{number}/jobs/{job}/logs", Tags: tags,
		Summary: "A job's log lines", Description: "Scope: read.",
		Responses: map[string]*huma.Response{"200": text("text/plain", "One log line per line")},
	}, s.handleRunLogs)
	register(api, huma.Operation{
		OperationID: "cancelRun", Method: http.MethodPost, Path: runs + "/{number}/cancel", Tags: tags,
		Summary: "Cancel a run", Description: "Scope: write.",
	}, s.handleCancelRun)
	register(api, huma.Operation{
		OperationID: "rerunRun", Method: http.MethodPost, Path: runs + "/{number}/rerun", Tags: tags,
		Summary: "Rerun a run", Description: "Scope: write.",
	}, s.handleRerunRun)
	register(api, huma.Operation{
		OperationID: "listRunArtifacts", Method: http.MethodGet, Path: runs + "/{number}/artifacts", Tags: tags,
		Summary: "List a run's artifacts",
		Description: "Scope: read. Jobs upload artifacts with upload-artifact; they're deleted with the run, " +
			"or earlier when the upload set retention-days.",
	}, s.handleListRunArtifacts)
	register(api, huma.Operation{
		OperationID: "downloadRunArtifact", Method: http.MethodGet, Path: runs + "/{number}/artifacts/{name}",
		Tags: tags, Summary: "Download an artifact as a zip", Description: "Scope: read. Supports range requests.",
		Responses: map[string]*huma.Response{
			"200": text("application/zip", "The artifact's zip; its ETag is its sha256"),
		},
	}, stream[runArtifactInput](s.handleDownloadRunArtifact))
	register(api, huma.Operation{
		OperationID: "dispatchWorkflow", Method: http.MethodPost, Path: "/api/repos/{owner}/{repo}/workflows/dispatch",
		Tags: tags, DefaultStatus: http.StatusCreated, Summary: "Run a workflow with workflow_dispatch",
		Description: "Scope: write. Unknown inputs are refused, and choice and boolean values are checked.",
	}, s.handleDispatch)
}

func (s *Server) registerActionsSettings(api huma.API) {
	tags := []string{"Actions"}
	secrets := "/api/repos/{owner}/{repo}/secrets"
	variables := "/api/repos/{owner}/{repo}/variables"
	register(api, huma.Operation{
		OperationID: "listSecrets", Method: http.MethodGet, Path: secrets, Tags: tags,
		Summary: "List secrets, without their values", Description: "Scope: admin.",
	}, s.handleListSecrets)
	register(api, huma.Operation{
		OperationID: "setSecret", Method: http.MethodPut, Path: secrets + "/{name}", Tags: tags,
		Summary: "Set a secret", Description: "Scope: admin.",
	}, s.handleSetSecret)
	register(api, huma.Operation{
		OperationID: "deleteSecret", Method: http.MethodDelete, Path: secrets + "/{name}", Tags: tags,
		Summary: "Delete a secret", Description: "Scope: admin.",
	}, s.handleDeleteSecret)
	register(api, huma.Operation{
		OperationID: "listVariables", Method: http.MethodGet, Path: variables, Tags: tags,
		Summary: "List variables", Description: "Scope: read.",
	}, s.handleListVariables)
	register(api, huma.Operation{
		OperationID: "setVariable", Method: http.MethodPut, Path: variables + "/{name}", Tags: tags,
		Summary: "Set a variable", Description: "Scope: write.",
	}, s.handleSetVariable)
	register(api, huma.Operation{
		OperationID: "deleteVariable", Method: http.MethodDelete, Path: variables + "/{name}", Tags: tags,
		Summary: "Delete a variable", Description: "Scope: write.",
	}, s.handleDeleteVariable)
}

func (s *Server) registerRunners(api huma.API) {
	tags := []string{"Runners"}
	register(api, huma.Operation{
		OperationID: "listRunners", Method: http.MethodGet, Path: "/api/runners", Tags: tags,
		Summary:     "List runners",
		Description: "Scope: admin, unrestricted. online means seen in the last minute.",
	}, s.handleListRunners)
	register(api, huma.Operation{
		OperationID: "createRunner", Method: http.MethodPost, Path: "/api/runners", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Create a runner for a config-file connection",
		Description: "Scope: admin, unrestricted. The token is returned once.",
	}, s.handleCreateRunner)
	register(api, huma.Operation{
		OperationID: "deleteRunner", Method: http.MethodDelete, Path: "/api/runners/{id}", Tags: tags,
		Summary: "Delete a runner", Description: "Scope: admin, unrestricted.",
	}, s.handleDeleteRunner)
	register(api, huma.Operation{
		OperationID: "listRunnerTokens", Method: http.MethodGet, Path: "/api/runners/tokens", Tags: tags,
		Summary: "List registration tokens", Description: "Scope: admin, unrestricted.",
	}, s.handleListRunnerTokens)
	register(api, huma.Operation{
		OperationID: "createRunnerToken", Method: http.MethodPost, Path: "/api/runners/tokens", Tags: tags,
		DefaultStatus: http.StatusCreated, Summary: "Create a registration token for forgejo-runner register",
		Description: "Scope: admin, unrestricted. The secret is returned once.",
	}, s.handleCreateRunnerToken)
	register(api, huma.Operation{
		OperationID: "deleteRunnerToken", Method: http.MethodDelete, Path: "/api/runners/tokens/{id}", Tags: tags,
		Summary:     "Delete a registration token",
		Description: "Scope: admin, unrestricted. Runners it registered are kept.",
	}, s.handleDeleteRunnerToken)
}

func (s *Server) registerAdmin(api huma.API) {
	tags := []string{"Admin"}
	register(api, huma.Operation{
		OperationID: "createBackup", Method: http.MethodPost, Path: "/api/admin/backup", Tags: tags,
		Summary:     "Stream a backup as a tar",
		Description: "Scope: admin, unrestricted. Writes wait while the database and repositories are copied.",
		Responses:   map[string]*huma.Response{"200": text("application/x-tar", "The backup")},
	}, stream[struct{}](s.handleBackup))
	register(api, huma.Operation{
		OperationID: "setReadOnly", Method: http.MethodPost, Path: "/api/admin/readonly", Tags: tags,
		Summary:     "Turn read-only mode on or off",
		Description: "Scope: admin, unrestricted. The mode lives in memory, so a restart turns it off.",
	}, s.handleReadOnly)
	register(api, huma.Operation{
		OperationID: "getStatus", Method: http.MethodGet, Path: "/api/admin/status", Tags: tags,
		Summary: "Read-only mode and the last backup", Description: "Scope: admin, unrestricted.",
	}, s.handleStatus)
	register(api, huma.Operation{
		OperationID: "checkStorage", Method: http.MethodGet, Path: "/api/admin/storage-check", Tags: tags,
		Summary:     "Stored files the database refers to but storage lacks",
		Description: "Scope: admin, unrestricted.",
	}, s.handleStorageCheck)
	register(api, huma.Operation{
		OperationID: "collectRegistry", Method: http.MethodPost, Path: "/api/admin/registry-gc", Tags: tags,
		Summary:     "Delete registry layers and manifests no tag refers to",
		Description: "Scope: admin, unrestricted. Lyra is read-only while it runs.",
	}, s.handleRegistryGC)
}

func (s *Server) registerWorkspaces(api huma.API) {
	tags := []string{"Workspaces"}
	repository := "/api/repos/{owner}/{repo}"
	register(api, huma.Operation{
		OperationID: "getRepositoryTree", Method: http.MethodGet, Path: repository + "/tree", Tags: tags,
		Summary: "Browse repository files and rendered README", Description: "Scope: read.",
	}, s.handleTree)
	register(api, huma.Operation{
		OperationID: "getRepositoryBlob", Method: http.MethodGet, Path: repository + "/blob", Tags: tags,
		Summary: "Read highlighted source or binary/large-file metadata", Description: "Scope: read.",
	}, s.handleBlob)
	register(api, huma.Operation{
		OperationID: "getRepositoryBlame", Method: http.MethodGet, Path: repository + "/blame", Tags: tags,
		Summary: "Read the commit that last changed each line of a file", Description: "Scope: read.",
	}, s.handleBlame)
	register(api, huma.Operation{
		OperationID: "getRepositoryRawFile", Method: http.MethodGet, Path: repository + "/raw", Tags: tags,
		Summary:     "Download the original file bytes",
		Description: "Scope: read. Served with nosniff and a sandbox policy.",
		Responses: map[string]*huma.Response{"200": {
			Description: "Original repository file",
			Content: map[string]*huma.MediaType{
				"application/octet-stream": {Schema: &huma.Schema{Type: "string", Format: "binary"}},
				"text/plain":               {Schema: &huma.Schema{Type: "string"}},
			},
		}},
	}, stream[sourceInput](s.handleRawBlob))
	api.OpenAPI().AddOperation(&huma.Operation{
		OperationID: "downloadArchive", Method: http.MethodGet, Path: "/{owner}/{repo}/archive/{archive}",
		Tags: tags, Summary: "Download the files at a ref as a .tar.gz or .zip archive",
		Description: "Scope: read. The archive parameter is a branch, tag, or commit followed by .tar.gz or .zip; " +
			"the ref may contain slashes. Files sit in a <repo>-<ref> directory.",
		Parameters: pathParams("owner", "repo", "archive"),
		Responses: map[string]*huma.Response{"200": {
			Description: "The archive",
			Content: map[string]*huma.MediaType{
				"application/gzip": {Schema: &huma.Schema{Type: "string", Format: "binary"}},
				"application/zip":  {Schema: &huma.Schema{Type: "string", Format: "binary"}},
			},
		}},
	})
	register(api, huma.Operation{
		OperationID: "listRepositoryFiles", Method: http.MethodGet, Path: repository + "/files", Tags: tags,
		Summary: "List recursive file paths for the file finder", Description: "Scope: read.",
	}, s.handleFiles)
	register(api, huma.Operation{
		OperationID: "getIssueWorkspace", Method: http.MethodGet,
		Path: repository + "/issues/{number}/view", Tags: tags,
		Summary: "Read an issue with rendered discussion and permissions", Description: "Scope: read.",
	}, s.handleItemWorkspace(kindIssue))
	register(api, huma.Operation{
		OperationID: "getPullWorkspace", Method: http.MethodGet, Path: repository + "/pulls/{number}/view", Tags: tags,
		Summary:     "Read a pull request with rendered discussion, merge requirements, and checks",
		Description: "Scope: read.",
	}, s.handleItemWorkspace(kindPull))
	register(api, huma.Operation{
		OperationID: "getPullPatch", Method: http.MethodGet, Path: repository + "/pulls/{number}/patch", Tags: tags,
		Summary: "Read structured, highlighted diffs and anchored comments", Description: "Scope: read.",
	}, s.handlePullPatch)
	register(api, huma.Operation{
		OperationID: "getCommitWorkspace", Method: http.MethodGet, Path: repository + "/commits/{rev}/view", Tags: tags,
		Summary: "Read a commit with checks and structured diffs", Description: "Scope: read.",
	}, s.handleCommitWorkspace)
	register(api, huma.Operation{
		OperationID: "getCompareWorkspace", Method: http.MethodGet, Path: repository + "/compare/view", Tags: tags,
		Summary: "Compare two refs: the commits head adds and structured diffs", Description: "Scope: read.",
	}, s.handleCompareWorkspace)
	register(api, huma.Operation{
		OperationID: "listWorkflows", Method: http.MethodGet, Path: repository + "/workflows", Tags: tags,
		Summary: "Discover workflows and declared manual inputs at a ref", Description: "Scope: read.",
	}, s.handleWorkflows)
	register(api, huma.Operation{
		OperationID: "renderMarkdown", Method: http.MethodPost, Path: "/api/markdown", Tags: tags,
		Summary:     "Preview sanitized Markdown",
		Description: "Scope: any. This read-only operation remains available during maintenance.",
	}, s.handleMarkdown)
	register(api, huma.Operation{
		OperationID: "getCodeStyles", Method: http.MethodGet, Path: "/api/code.css", Tags: tags,
		Summary: "Read syntax highlighting styles for light and dark appearance", Description: "Scope: any.",
		Responses: map[string]*huma.Response{"200": text("text/css", "Chroma styles")},
	}, stream[struct{}](s.handleCodeCSS))
}
