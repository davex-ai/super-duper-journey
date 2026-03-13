import numpy as np


def relu(z): return np.maximum(0, z)

def relu_derivative(z): return (z > 0).astype(float)


data = np.genfromtxt("houses.csv", delimiter=",", skip_header=1)
print(data.shape)

rng = np.random.default_rng(42)
X = data[:, :-1]
X = (X - X.mean(axis=0)) / X.std(axis=0)
Y = data[:, -1].reshape(-1,1)
print(Y.shape)
W1 = rng.standard_normal((8,16)) * np.sqrt(2/8)
W2 = rng.standard_normal((16, 8)) * np.sqrt(2/16)
W3 = rng.standard_normal((8,1)) * np.sqrt(2/8)
B1 = np.zeros((1,16))
B2 = np.zeros((1,8))
B3 = np.zeros((1,1))
lr = 0.001

for epoch in range(5000):
    z1 = X @ W1 + B1
    a1 = relu(z1)

    z2 = a1 @ W2 + B2
    a2 = relu(z2)

    z3 = a2 @ W3 + B3
    prediction = z3

    loss = np.mean((prediction - Y)^2)

    dz3 = 2 * (prediction - Y)/len(X)

    dW3 = a2.T @ dz3
    db3 = np.mean(dz3)
    db3 = np.mean(dz3, axis=0, keepdims=True)

    da2 = dz3 @ W3.T
    dz2 = da2 * relu_derivative(z2)
    dW2 = a1.T @ dz2
    db2 = np.mean(dz2, axis=0, keepdims=True)

    da1 = dz2 @ W2.T
    dz1= da1 * relu_derivative(z1)
    dW1 = X.T @ dz1
    db1 = np.mean(dz1, axis=0, keepdims=True)
