// "Mjue Jirani Yako.scr": kizindua kidogo cha screen saver ya Windows.
// Windows huita: /s (anza saver), /c (mipangilio), /p <hwnd> (preview ndogo).
// Kinaanzisha MjueJiraniYako.exe iliyo kwenye folda hiyo hiyo na kusubiri imalize.
//
// Toleo 1.5: kizindua chenyewe kinasikiliza kibodi, kipanya na skrini ya kugusa. Ukibonyeza kitufe
// chochote, ukibofya, ukisogeza kipanya au ukigusa skrini, kinafunga app nzima (pamoja na process zake
// zote kupitia Job Object) papo hapo. Hivyo skrini haikwami tena kuwa nyeusi hata kama ukurasa
// wa app bado unapakia au haujapata focus.
package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

var (
	user32   = syscall.NewLazyDLL("user32.dll")
	kernel32 = syscall.NewLazyDLL("kernel32.dll")

	pGetCursorPos     = user32.NewProc("GetCursorPos")
	pGetLastInputInfo = user32.NewProc("GetLastInputInfo")
	pGetAsyncKeyState = user32.NewProc("GetAsyncKeyState")

	pCreateJobObject    = kernel32.NewProc("CreateJobObjectW")
	pSetInfoJobObject   = kernel32.NewProc("SetInformationJobObject")
	pAssignProcessToJob = kernel32.NewProc("AssignProcessToJobObject")
	pTerminateJobObject = kernel32.NewProc("TerminateJobObject")
	pOpenProcess        = kernel32.NewProc("OpenProcess")
)

type point struct{ X, Y int32 }
type lastInputInfo struct {
	Size uint32
	Time uint32
}

// JOBOBJECT_EXTENDED_LIMIT_INFORMATION (amd64)
type ioCounters struct{ a, b, c, d, e, f uint64 }
type basicLimit struct {
	PerProcessUserTimeLimit int64
	PerJobUserTimeLimit     int64
	LimitFlags              uint32
	_                       uint32
	MinimumWorkingSetSize   uintptr
	MaximumWorkingSetSize   uintptr
	ActiveProcessLimit      uint32
	_                       uint32
	Affinity                uintptr
	PriorityClass           uint32
	SchedulingClass         uint32
}
type extLimit struct {
	Basic                 basicLimit
	Io                    ioCounters
	ProcessMemoryLimit    uintptr
	JobMemoryLimit        uintptr
	PeakProcessMemoryUsed uintptr
	PeakJobMemoryUsed     uintptr
}

func cursor() (point, bool) {
	var p point
	r, _, _ := pGetCursorPos.Call(uintptr(unsafe.Pointer(&p)))
	return p, r != 0
}

func lastInput() uint32 {
	li := lastInputInfo{Size: 8}
	pGetLastInputInfo.Call(uintptr(unsafe.Pointer(&li)))
	return li.Time
}

// anyKeyDown: kitufe chochote cha kibodi au cha kipanya kimebonyezwa tangu ukaguzi uliopita
func anyKeyDown() bool {
	down := false
	for vk := 1; vk < 255; vk++ {
		r, _, _ := pGetAsyncKeyState.Call(uintptr(vk))
		if r&0x8001 != 0 {
			down = true
		}
	}
	return down
}

func newKillJob() uintptr {
	job, _, _ := pCreateJobObject.Call(0, 0)
	if job == 0 {
		return 0
	}
	var info extLimit
	info.Basic.LimitFlags = 0x2000 // JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
	pSetInfoJobObject.Call(job, 9, uintptr(unsafe.Pointer(&info)), unsafe.Sizeof(info))
	return job
}

func main() {
	self, err := os.Executable()
	if err != nil {
		return
	}
	dir := filepath.Dir(self)
	exe := filepath.Join(dir, "MjueJiraniYako.exe")
	mode := "/c"
	if len(os.Args) > 1 {
		a := strings.ToLower(os.Args[1])
		switch {
		case strings.HasPrefix(a, "/p"), strings.HasPrefix(a, "-p"):
			return // preview ndogo haitumiki
		case strings.HasPrefix(a, "/s"), strings.HasPrefix(a, "-s"):
			mode = "/s"
		}
	}
	cmd := exec.Command(exe, mode, "--from-scr")
	cmd.Dir = dir
	if mode != "/s" {
		_ = cmd.Run()
		return
	}

	job := newKillJob()
	if err := cmd.Start(); err != nil {
		return
	}
	if job != 0 {
		// PROCESS_SET_QUOTA | PROCESS_TERMINATE
		h, _, _ := pOpenProcess.Call(0x0100|0x0001, 0, uintptr(cmd.Process.Pid))
		if h != 0 {
			pAssignProcessToJob.Call(job, h)
			syscall.CloseHandle(syscall.Handle(h))
		}
	}
	done := make(chan struct{})
	go func() { _ = cmd.Wait(); close(done) }()

	stop := func() {
		if job != 0 {
			pTerminateJobObject.Call(job, 0)
		}
		_ = cmd.Process.Kill()
		os.Exit(0)
	}

	// Muda mfupi wa kuanza: Windows yenyewe inaweza kusogeza cursor kidogo wakati saver inawaka
	time.Sleep(700 * time.Millisecond)
	start, _ := cursor()
	base := lastInput()
	anyKeyDown() // safisha hali ya zamani ya vitufe
	tk := time.NewTicker(50 * time.Millisecond)
	defer tk.Stop()
	for {
		select {
		case <-done:
			if job != 0 {
				pTerminateJobObject.Call(job, 0) // process ndogo zilizobaki
			}
			return
		case <-tk.C:
			p, ok := cursor()
			if ok {
				dx, dy := p.X-start.X, p.Y-start.Y
				if dx < 0 {
					dx = -dx
				}
				if dy < 0 {
					dy = -dy
				}
				if dx+dy > 10 {
					stop()
				}
			}
			if anyKeyDown() {
				stop()
			}
			// mguso wa skrini (touch) au kalamu: huonekana kama input mpya hata kama cursor haikusogea sana
			if li := lastInput(); li != base {
				base = li
				if p2, ok2 := cursor(); ok2 && (p2.X != start.X || p2.Y != start.Y) {
					stop()
				}
			}
		}
	}
}
