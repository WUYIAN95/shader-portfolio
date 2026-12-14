cmake_minimum_required(VERSION 3.20)
project(RTIOW)
add_executable(RTIOW PPM.cpp
        vec3.h
        color.h
        ray.h
        hittable.h
        sphere.h
        hittable_list.h
        rt.h
        interval.h
        camera.h
        material.h
        ../cassels.cpp
        "../untitled/sequential search.cpp")