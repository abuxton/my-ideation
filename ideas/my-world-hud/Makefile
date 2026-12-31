#   make test    check the focus and zoom rules
#   make wasm    rebuild the simulator after changing the C++ (needs zig)
CXX ?= c++
CXXFLAGS ?= -std=c++11 -Wall -Wextra -O2
ZIG ?= zig
CORE = core/Hud.cpp core/Hud.h

test: core/test_hud
	./core/test_hud

core/test_hud: core/test_hud.cpp $(CORE)
	$(CXX) $(CXXFLAGS) -o $@ core/test_hud.cpp core/Hud.cpp

# The page is opened straight from disk, where browsers block loading .wasm
# files, so the module is written into a script as text.
wasm: simulator/hud.wasm.js
simulator/hud.wasm.js: simulator/wasm.cpp $(CORE)
	$(ZIG) c++ -target wasm32-wasi -mexec-model=reactor -std=c++11 -Os -s \
	  -fno-exceptions -o simulator/hud.wasm simulator/wasm.cpp core/Hud.cpp
	printf '// Built from ../core by "make wasm". Do not edit.\nwindow.HUD_WASM = "%s";\n' \
	  "$$(base64 < simulator/hud.wasm | tr -d '\n')" > $@
	rm simulator/hud.wasm

clean:
	rm -f core/test_hud

.PHONY: test wasm clean
