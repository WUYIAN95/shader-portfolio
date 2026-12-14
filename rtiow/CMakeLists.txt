cmake_minimum_required(VERSION 3.20)
project(RTIOW LANGUAGES CXX)

# Standalone build wrapper. The original CLion file is in source/CMakeLists.txt.
add_executable(RTIOW source/PPM.cpp)
add_executable(RTIOW_preview source/PPM_demo.cpp)
target_compile_features(RTIOW PRIVATE cxx_std_17)
target_compile_features(RTIOW_preview PRIVATE cxx_std_17)
