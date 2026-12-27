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
	if err := fromMachine(r, input.Machine); err != nil {
		return nil, err
	}
	machine, err := s.store.SaveMachine(r.Context(), store.Machine{Name: input.Machine, Agents: input.Body.Agents})
	if err != nil {
		return nil, err
	}
	return reply(machine)
}

type chatReport struct {
	ID      string `json:"id" minLength:"1" maxLength:"200"`
	State   string `json:"state" pattern:"^(working|waiting|done|gone)$" doc:"working, waiting, done or gone"`
	Message string `json:"message" maxLength:"1000" doc:"The last thing its agent said."`
}

type machineInput struct {
	Machine string `path:"machine"`
}

type reportChatsInput struct {
	Machine string `path:"machine"`
	Body    []chatReport
}

func fromMachine(r *http.Request, machine string) error {
	id := identityFrom(r)
	if !id.can(scopeWrite, "") {
		return forbidden("reporting a machine needs an unrestricted write token")
	}
	if id.actor.Machine != machine {
		return forbidden("a machine reports only for itself")
	}
	return nil
}

func (s *Server) handleWantedChats(r *http.Request, input *machineInput) (*body[[]string], error) {
	if err := fromMachine(r, input.Machine); err != nil {
		return nil, err
	}
	chats, err := s.store.WantedChats(r.Context(), input.Machine)
	if err != nil {
		return nil, err
	}
	return reply(chats)
}

func (s *Server) handleReportChats(r *http.Request, input *reportChatsInput) (*body[[]string], error) {
	if err := fromMachine(r, input.Machine); err != nil {
		return nil, err
	}
	chats := []store.Chat{}
	for _, chat := range input.Body {
		chats = append(chats, store.Chat{ID: chat.ID, State: chat.State, Message: chat.Message})
	}
	if err := s.store.SaveChats(r.Context(), input.Machine, chats); err != nil {
		return nil, err
	}
	return s.handleWantedChats(r, &machineInput{Machine: input.Machine})
}
