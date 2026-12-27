package server

import (
	"net/http"

	"github.com/muchobien/lyra/internal/store"
)

type reportMachineRequest struct {
	Agents []store.MachineAgent `json:"agents" maxItems:"50"`
}

type reportMachineInput struct {
	Machine string `path:"machine"`
	Body    reportMachineRequest
}

func (s *Server) handleReportMachine(r *http.Request, input *reportMachineInput) (*body[store.Machine], error) {
	id := identityFrom(r)
	if !id.can(scopeWrite, "") {
		return nil, forbidden("reporting a machine needs an unrestricted write token")
	}
	if id.actor.Machine != input.Machine {
		return nil, forbidden("a machine reports only for itself")
	}
	machine, err := s.store.SaveMachine(r.Context(), store.Machine{Name: input.Machine, Agents: input.Body.Agents})
	if err != nil {
		return nil, err
	}
	return reply(machine)
}
