functions {
  vector bocpd_result(vector y, array[] int observed, real hazard,
                      real prior_mean, real prior_variance, real noise) {
    int T = num_elements(y);
    vector[T] log_weights = rep_vector(negative_infinity(), T);
    vector[T] means = rep_vector(prior_mean, T);
    vector[T] variances = rep_vector(prior_variance, T);
    real log_evidence = 0;
    vector[T + 1] result;
    for (t in 1:T) {
      vector[t] next_weights;
      vector[t] next_means;
      vector[t] next_variances;
      real normalizer;
      for (s in 1:t) {
        real m;
        real v;
        if (s == 1) {
          m = prior_mean;
          v = prior_variance;
          next_weights[s] = t == 1 ? 0 : log(hazard);
        } else {
          m = means[s - 1];
          v = variances[s - 1];
          next_weights[s] = log1m(hazard) + log_weights[s - 1];
        }
        if (observed[t] == 1) {
          next_weights[s] += normal_lpdf(y[t] | m, sqrt(v + noise));
          next_variances[s] = inv(inv(v) + inv(noise));
          next_means[s] = next_variances[s] * (m / v + y[t] / noise);
        } else {
          next_means[s] = m;
          next_variances[s] = v;
        }
      }
      normalizer = log_sum_exp(next_weights);
      log_evidence += normalizer;
      log_weights[1:t] = next_weights - normalizer;
      means[1:t] = next_means;
      variances[1:t] = next_variances;
    }
    result[1] = log_evidence;
    result[2:(T + 1)] = exp(log_weights);
    return result;
  }
}
data {
  int<lower=1> T;
  vector[T] y;
  array[T] int<lower=0, upper=1> observed;
  real<lower=0, upper=1> hazard;
  real prior_mean;
  real<lower=0> prior_variance;
  real<lower=0> noise;
}
model {}
generated quantities {
  vector[T + 1] result = bocpd_result(y, observed, hazard, prior_mean,
                                      prior_variance, noise);
}
