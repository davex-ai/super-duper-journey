import numpy as np


def relu(z): return np.maximum(0, z)

def relu_derivative(z): return (z > 0).astype(float)


data = np.genfromtxt("houses.csv", delimiter=",", skip_header=1)
print(data.shape)

rng = np.random.default_rng(42)
X = data[:, :-1]
Y = data[:, -1].reshape(-1,1)
print(Y.shape)
W1 = rng.standard_normal((8,16)) * np.sqrt(2/8)
W2 = rng.standard_normal((16, 8)) * np.sqrt(2/16)
W3 = rng.standard_normal((8,1)) * np.sqrt(2/8)
B1 = np.zeros((1,16))
B2 = np.zeros((1,8))
B3 = np.zeros((1,1))

z1 = X @ W1 + B1
a1 = relu(z1)

z2 = a1 @ W2 + B2
a2 = relu(z2)

z3 = a2 @ W3 + B3
prediction = z3