package cli

import (
	"regexp"
	"strings"
)

var secretPatterns = []*regexp.Regexp{
	regexp.MustCompile(`(?s)-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----`),
	regexp.MustCompile(`\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}`),
	regexp.MustCompile(`\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_\w{40,})`),
	regexp.MustCompile(`\bglpat-[\w-]{20,}`),
	regexp.MustCompile(`\bxox[abprs]-[\w-]{10,}`),
	regexp.MustCompile(`\b(?:AKIA|ASIA)[A-Z0-9]{16}\b`),
	regexp.MustCompile(`\bsk-(?:ant-|proj-)?[\w-]{20,}`),
	regexp.MustCompile(`\b(?:sk|rk|pk|whsec)_(?:live_|test_)?[A-Za-z0-9]{16,}`),
	regexp.MustCompile(`\bAIza[\w-]{35}`),
	regexp.MustCompile(`\bnpm_[A-Za-z0-9]{36}`),
}

var (
	authorization = regexp.MustCompile(`(?i)\b(Bearer|Basic|token)\s+[\w.~+/=-]{16,}`)
	urlPassword   = regexp.MustCompile(`(?i)(\b[a-z][a-z0-9+.-]*://[^\s:@/]+:)[^\s@/]+@`)
	assignment    = regexp.MustCompile(`(?i)(\b[\w-]*(?:password|passwd|secret|token|(?:api|access|private)[_-]?key)` +
		`(?:[_-]?key)?["']?\s*[:=]\s*["']?)([^\s"',;` + "`" + `)]+)`)
)

func redact(text string) string {
	for _, pattern := range secretPatterns {
		text = pattern.ReplaceAllString(text, "[redacted]")
	}
	text = authorization.ReplaceAllString(text, "$1 [redacted]")
	text = urlPassword.ReplaceAllString(text, "${1}[redacted]@")
	return assignment.ReplaceAllStringFunc(text, func(match string) string {
		parts := assignment.FindStringSubmatch(match)
		value := strings.ToLower(parts[2])
		mixed := strings.ContainsAny(value, "0123456789") && strings.ContainsAny(value, "abcdefghijklmnopqrstuvwxyz")
		if len(value) >= 20 || len(value) >= 8 && mixed {
			return parts[1] + "[redacted]"
		}
		return match
	})
}
