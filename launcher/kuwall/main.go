// kuwall.exe <hwnd>: inaweka dirisha la "wallpaper inayosonga" nyuma ya ikoni za desktop
// (ndani ya WorkerW), kisha inaripoti kipanya kwa app kupitia stdout:
//   ok                 dirisha limewekwa
//   m <x> <y> <0|1>    kipanya (pixel za dirisha), 1 = kiko juu ya desktop
//   c <x> <y>          mbofyo juu ya desktop
//   fail <sababu>      imeshindikana
// Inafunga yenyewe dirisha likifungwa au stdin ikifungwa.
package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"syscall"
	"time"
	"unsafe"
)

var (
	user32               = syscall.NewLazyDLL("user32.dll")
	pFindWindowW         = user32.NewProc("FindWindowW")
	pFindWindowExW       = user32.NewProc("FindWindowExW")
	pSendMessageTimeoutW = user32.NewProc("SendMessageTimeoutW")
	pEnumWindows         = user32.NewProc("EnumWindows")
	pSetParent           = user32.NewProc("SetParent")
	pSetWindowPos        = user32.NewProc("SetWindowPos")
	pShowWindow          = user32.NewProc("ShowWindow")
	pIsWindow            = user32.NewProc("IsWindow")
	pGetCursorPos        = user32.NewProc("GetCursorPos")
	pGetAsyncKeyState    = user32.NewProc("GetAsyncKeyState")
	pWindowFromPoint     = user32.NewProc("WindowFromPoint")
	pGetClassNameW       = user32.NewProc("GetClassNameW")
	pScreenToClient      = user32.NewProc("ScreenToClient")
	pMonitorFromPoint    = user32.NewProc("MonitorFromPoint")
	pGetMonitorInfoW     = user32.NewProc("GetMonitorInfoW")
	pGetSystemMetrics    = user32.NewProc("GetSystemMetrics")
	pGetAncestor         = user32.NewProc("GetAncestor")
	pSetProcessDpiAware  = user32.NewProc("SetProcessDPIAware")
	pGetWindowLongPtrW   = user32.NewProc("GetWindowLongPtrW")
	pSetWindowLongPtrW   = user32.NewProc("SetWindowLongPtrW")
)

type point struct{ X, Y int32 }
type rect struct{ L, T, R, B int32 }
type monInfo struct {
	Size        uint32
	Mon, Work   rect
	Flags       uint32
}

func u16(s string) *uint16 { p, _ := syscall.UTF16PtrFromString(s); return p }

func className(h uintptr) string {
	buf := make([]uint16, 128)
	pGetClassNameW.Call(h, uintptr(unsafe.Pointer(&buf[0])), 128)
	return syscall.UTF16ToString(buf)
}

func findWorkerW() uintptr {
	progman, _, _ := pFindWindowW.Call(uintptr(unsafe.Pointer(u16("Progman"))), 0)
	if progman == 0 {
		return 0
	}
	var res uintptr
	pSendMessageTimeoutW.Call(progman, 0x052C, 0xD, 0x1, 0, 1000, uintptr(unsafe.Pointer(&res)))
	pSendMessageTimeoutW.Call(progman, 0x052C, 0, 0, 0, 1000, uintptr(unsafe.Pointer(&res)))
	var worker uintptr
	cb := syscall.NewCallback(func(h, l uintptr) uintptr {
		dv, _, _ := pFindWindowExW.Call(h, 0, uintptr(unsafe.Pointer(u16("SHELLDLL_DefView"))), 0)
		if dv != 0 {
			w, _, _ := pFindWindowExW.Call(0, h, uintptr(unsafe.Pointer(u16("WorkerW"))), 0)
			if w != 0 {
				worker = w
			}
		}
		return 1
	})
	pEnumWindows.Call(cb, 0)
	if worker == 0 {
		// Windows 11 24H2 na kuendelea: WorkerW iko ndani ya Progman
		worker, _, _ = pFindWindowExW.Call(progman, 0, uintptr(unsafe.Pointer(u16("WorkerW"))), 0)
	}
	return worker
}

func main() {
	if len(os.Args) < 2 {
		fmt.Println("fail args")
		return
	}
	pSetProcessDpiAware.Call()
	h64, err := strconv.ParseUint(os.Args[1], 10, 64)
	if err != nil || h64 == 0 {
		fmt.Println("fail hwnd")
		return
	}
	hwnd := uintptr(h64)
	worker := findWorkerW()
	if worker == 0 {
		fmt.Println("fail workerw")
		return
	}
	// dirisha la mtoto: WS_CHILD, bila WS_POPUP
	const gwlStyle = ^uintptr(15) // -16
	st, _, _ := pGetWindowLongPtrW.Call(hwnd, gwlStyle)
	st = (st &^ 0x80000000) | 0x40000000
	pSetWindowLongPtrW.Call(hwnd, gwlStyle, st)
	pSetParent.Call(hwnd, worker)

	// skrini kuu, kwa pixel halisi, kulingana na asili ya virtual screen
	var mi monInfo
	mi.Size = uint32(unsafe.Sizeof(mi))
	mon, _, _ := pMonitorFromPoint.Call(0, 1) // MONITOR_DEFAULTTOPRIMARY
	pGetMonitorInfoW.Call(mon, uintptr(unsafe.Pointer(&mi)))
	vx, _, _ := pGetSystemMetrics.Call(76)
	vy, _, _ := pGetSystemMetrics.Call(77)
	x := int(mi.Mon.L) - int(int32(vx))
	y := int(mi.Mon.T) - int(int32(vy))
	if className(worker) == "WorkerW" {
		if par, _, _ := pGetAncestor.Call(worker, 1); par != 0 && className(par) == "Progman" {
			x, y = int(mi.Mon.L)-int(int32(vx)), int(mi.Mon.T)-int(int32(vy))
		}
	}
	w, h := int(mi.Mon.R-mi.Mon.L), int(mi.Mon.B-mi.Mon.T)
	pSetWindowPos.Call(hwnd, 0, uintptr(x), uintptr(y), uintptr(w), uintptr(h), 0x0010|0x0040) // NOACTIVATE|SHOWWINDOW
	pShowWindow.Call(hwnd, 4)                                                                    // SW_SHOWNOACTIVATE
	fmt.Println("ok")

	// stdin ikifungwa (app imefungwa), tunamaliza
	go func() { r := bufio.NewReader(os.Stdin); for { if _, err := r.ReadByte(); err != nil { os.Exit(0) } } }()

	var last point
	lastOver, wasDown := false, false
	var downAt point
	tk := time.NewTicker(60 * time.Millisecond)
	for range tk.C {
		if ok, _, _ := pIsWindow.Call(hwnd); ok == 0 {
			fmt.Println("fail closed")
			return
		}
		var p point
		pGetCursorPos.Call(uintptr(unsafe.Pointer(&p)))
		under, _, _ := pWindowFromPoint.Call(uintptr(*(*uint64)(unsafe.Pointer(&p))))
		cn := className(under)
		over := cn == "SysListView32" || cn == "SHELLDLL_DefView" || cn == "WorkerW" || cn == "Progman"
		if !over && under != 0 {
			if top, _, _ := pGetAncestor.Call(under, 2); top == hwnd || under == hwnd {
				over = true
			}
		}
		down, _, _ := pGetAsyncKeyState.Call(0x01)
		isDown := down&0x8000 != 0
		c := p
		pScreenToClient.Call(hwnd, uintptr(unsafe.Pointer(&c)))
		if c != last || over != lastOver {
			o := 0
			if over {
				o = 1
			}
			fmt.Printf("m %d %d %d\n", c.X, c.Y, o)
			last, lastOver = c, over
		}
		if isDown && !wasDown {
			downAt = p
		}
		if !isDown && wasDown && over {
			dx, dy := p.X-downAt.X, p.Y-downAt.Y
			if dx*dx+dy*dy < 64 {
				fmt.Printf("c %d %d\n", c.X, c.Y)
			}
		}
		wasDown = isDown
	}
}
