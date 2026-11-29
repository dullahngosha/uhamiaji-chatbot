// "Mjue Jirani Yako.scr": kizindua kidogo cha screen saver ya Windows.
// Windows huita: /s (anza saver), /c (mipangilio), /p <hwnd> (preview ndogo).
// Kinaanzisha MjueJiraniYako.exe iliyo kwenye folda hiyo hiyo na kusubiri imalize.
package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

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
	_ = cmd.Run()
}
