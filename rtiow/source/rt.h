//
// Created by Lenovo on 2026/11/22.
//

#ifndef CLIONPROJECTS_RT_H
#define CLIONPROJECTS_RT_H
#include<cmath>
#include<cstdlib>
#include<random>
#include<iostream>
#include<limits>
#include<memory>
using std::make_shared;
using std::shared_ptr;
const double infinity=std::numeric_limits<double>::infinity();
const double pi=3.1415926535897932385;
inline double degrees_to_radians(double degree) {
    return degree*pi/180.;
}
inline double random_double() {
    static std::uniform_real_distribution<double>distribution(.0,1.);
    static std::mt19937 generator;
    return distribution(generator);
}
inline double random_double(double min,double max) {
    return min+(max-min)*random_double();
}
#include"color.h"
#include"ray.h"
#include"vec3.h"
#include"interval.h"
#endif //CLIONPROJECTS_RT_H
