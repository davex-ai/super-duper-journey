import numpy as np


def relu(z): return np.maximum(0, z)

def relu_derivative(z): return (z > 0).astype(float)


data = np.genfromtxt("houses.csv", delimiter=",", skip_header=1)
print(data.shape)

rng = np.random.default_rng(42)
X = data[:, :-1]
X = (X - X.mean(axis=0)) / X.std(axis=0)
Y = data[:, -1].reshape(-1,1)
W1 = rng.standard_normal((8,16)) * np.sqrt(2/8)
W2 = rng.standard_normal((16, 8)) * np.sqrt(2/16)
W3 = rng.standard_normal((8,1)) * np.sqrt(2/8)
B1 = np.zeros((1,16))
B2 = np.zeros((1,8))
B3 = np.zeros((1,1))
lr = 0.001
Y_mean = Y.mean()
Y_std = Y.std()

y_norm = (Y - Y_mean) / Y_std

for epoch in range(5000):
    z1 = X @ W1 + B1
    a1 = relu(z1)

    z2 = a1 @ W2 + B2
    a2 = relu(z2)

    z3 = a2 @ W3 + B3
    prediction = z3

    loss = np.mean((prediction - y_norm)**2)

    dz3 = 2 * (prediction - y_norm)/len(X)

    dW3 = a2.T @ dz3
    db3 = np.mean(dz3, axis=0, keepdims=True)

    da2 = dz3 @ W3.T
    dz2 = da2 * relu_derivative(z2)
    dW2 = a1.T @ dz2
    db2 = np.mean(dz2, axis=0, keepdims=True)

    da1 = dz2 @ W2.T
    dz1= da1 * relu_derivative(z1)
    dW1 = X.T @ dz1
    db1 = np.mean(dz1, axis=0, keepdims=True)

    W3 -= lr * dW3
    B3 -= lr * db3

    W2 -= lr * dW2
    B2 -= lr * db2

    W1 -= lr * dW1
    B1 -= lr * db1

    if epoch % 500 == 0:
        print(f"Epoch {epoch} Loss: {loss:.4f}")
        dead_h1 = np.mean(a1 == 0)
        dead_h2 = np.mean(a2 == 0)

        print(f"Dead neurons H1: {dead_h1:.2%}")
        print(f"Dead neurons H2: {dead_h2:.2%}")

test_house = np.array([[2000, 3, 2, 10, 5, 8, 0.1, 2]])

test_house = (test_house - X.mean(axis=0)) / X.std(axis=0)

z1 = test_house @ W1 + B1
a1 = relu(z1)

z2 = a1 @ W2 + B2
a2 = relu(z2)

z3 = a2 @ W3 + B3

pred_norm = z3
pred_price = pred_norm * Y_std + Y_mean

print("Predicted price:", pred_price[0][0])